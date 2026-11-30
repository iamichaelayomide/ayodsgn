<?php
declare(strict_types=1);

require_once __DIR__.'/connections.php';

final class TabAssistantTools {
    private const COLLECTIONS = ['tasks','goals','sections','roadmap'];
    private const FIELDS = [
        'task'=>['title','description','stage','assignee','dueDate','blocked','goalId','milestoneId'],
        'goal'=>['title','description','type','period','status','parentId'],
    ];

    public function __construct(private TabTeam $team, private array $grant) {}

    private function account(): int { return (int)$this->grant['account_id']; }

    private function collection(array $state, string $kind): array {
        return $state[match($kind) {'sections'=>'roadmapSections','roadmap'=>'milestones',default=>$kind}];
    }

    private function collectionName(array $args): string {
        $kind = $args['collection'] ?? '';
        if (!in_array($kind,self::COLLECTIONS,true)) throw new LifeError('Choose a Tab collection.');
        return $kind;
    }

    private function record(array $rows, string $id): array {
        foreach ($rows as $row) if ($row['id'] === $id) return $row;
        throw new LifeError('Item not found in this Tab workspace.',404);
    }

    private function page(array $rows, array $args, int $max = 30): array {
        $offset = $args['offset'] ?? 0;
        $limit = $args['limit'] ?? 20;
        if (!is_int($offset)||$offset<0||!is_int($limit)||$limit<1||$limit>$max) {
            throw new LifeError('Choose a valid page offset and limit.');
        }
        return ['items'=>array_slice($rows,$offset,$limit),
            'total'=>count($rows),'nextOffset'=>$offset+$limit<count($rows)?$offset+$limit:null];
    }

    private function listing(array $board, array $args): array {
        $kind = $this->collectionName($args);
        $rows = $this->collection($board['state'],$kind);
        $archived = $args['archived'] ?? false;
        if (!is_bool($archived)) throw new LifeError('Choose whether to show archived items.');
        $query = mb_strtolower(LifeStore::text($args['query']??'',200));
        $assignee = LifeStore::text($args['assignee']??'',254);
        if ($assignee==='me') $assignee=$board['me']['email'];
        $period = LifeStore::text($args['period']??'',10);
        $section = LifeStore::text($args['sectionId']??'',32);
        $stage = LifeStore::text($args['stage']??'',20);
        $rows = array_values(array_filter($rows,static fn($row)=>
            (bool)($row['archived']??false)===$archived &&
            ($query==='' || str_contains(mb_strtolower($row['title']."\n".($row['description']??'')),$query)) &&
            ($assignee==='' || ($row['assignee']??null)===$assignee) &&
            ($period==='' || ($row['period']??null)===$period) &&
            ($section==='' || ($row['sectionId']??null)===$section) &&
            ($stage==='' || ($row['stage']??null)===$stage)
        ));
        if ($kind==='roadmap') usort($rows,static fn($a,$b)=>$a['position']<=>$b['position']);
        $page = $this->page($rows,$args);
        $page['items'] = array_map(static function($row) {
            unset($row['descriptionDelta']);
            if (isset($row['description'])) $row['description']=mb_substr($row['description'],0,320);
            return $row;
        },$page['items']);
        return ['version'=>$board['version'],'collection'=>$kind]+$page;
    }

    private function get(array $board, array $args): array {
        $kind = $this->collectionName($args);
        $id = LifeStore::text($args['id']??'',32,true);
        $row = $this->record($this->collection($board['state'],$kind),$id);
        unset($row['descriptionDelta']);
        $commentKind = $kind==='roadmap'?'milestones':$kind;
        $comments = array_values(array_filter($board['state']['comments'],
            static fn($comment)=>$comment['itemId']===$id&&$comment['kind']===$commentKind));
        return ['version'=>$board['version'],'collection'=>$kind,'item'=>$row,'comments'=>$this->page($comments,$args,10)];
    }

    private function activity(array $args): array {
        $before=$args['before']??0;
        if (!is_int($before)||$before<0) throw new LifeError('Choose a valid activity cursor.');
        $id=LifeStore::text($args['id']??'',32);
        $activity=$this->team->events($this->account(),$before,$id);
        // Return event summaries. Full content is available through the linked records.
        $activity['events']=array_map(
            static fn($row)=>array_intersect_key($row,array_flip(['sequence','actor_name','kind','item_id','title','created_at'])),
            $activity['events']
        );
        return $activity;
    }

    private function save(array $board, array $input): array {
        if (!in_array(TabConnections::WRITE_SCOPE,explode(' ',$this->grant['scopes']),true)) {
            throw new LifeError('Reconnect Tab with permission to make changes.',403);
        }
        $kind=$input['kind']??'';
        if (!is_string($kind)||!isset(self::FIELDS[$kind])) throw new LifeError('Choose task or goal.');
        $id=LifeStore::text($input['id']??'',32);
        $request=LifeStore::text($input['requestId']??'',100,true);
        if (!preg_match('/^[a-zA-Z0-9._-]{8,100}$/D',$request)) throw new LifeError('Provide a unique request ID.');
        $patch=$input['fields']??null;
        if (!is_array($patch)||!$patch||array_diff(array_keys($patch),self::FIELDS[$kind])) {
            throw new LifeError('Provide editable fields for this task or goal.');
        }
        foreach ($patch as $field=>$value) {
            if ($field==='blocked' ? !is_bool($value) : !is_string($value)) {
                throw new LifeError('Provide a valid value for '.$field.'.');
            }
        }
        $version=$input['version']??($id===''?$board['version']:null);
        if (!is_int($version)) throw new LifeError('Read the latest item before updating it.',409);
        $previous=$id===''?[]:$this->record($board['state'][$kind.'s'],$id);
        $args=array_replace($previous,$patch,['id'=>$id]);
        if (($args['assignee']??'')==='me') $args['assignee']=$board['me']['email'];
        if (isset($patch['description']) && $patch['description']!==($previous['description']??'')) {
            unset($args['descriptionDelta']);
        }
        ksort($patch);
        $fingerprint=hash('sha256',json_encode([$kind,$id,$patch],JSON_THROW_ON_ERROR));
        return $this->team->mutate($this->account(),$version,$kind.'.save',$args,[
            'grantId'=>$this->grant['id'],'requestId'=>$request,'fingerprint'=>$fingerprint,
        ])['assistantResult'];
    }

    public function call(string $name, array $args): array {
        if ($name==='tab_activity') return $this->activity($args);
        if (!in_array($name,['tab_overview','tab_list','tab_get','tab_save'],true)) {
            throw new LifeError('Tool not found.',404);
        }
        $board=$this->team->read($this->account());
        return match($name) {
            'tab_overview'=>['workspace'=>$board['state']['name'],'timezone'=>$board['state']['timezone'],
                'currentDate'=>(new DateTimeImmutable('now',new DateTimeZone($board['state']['timezone'])))->format('Y-m-d'),
                'signedInAs'=>$board['me'],'version'=>$board['version'],
                'canWrite'=>in_array(TabConnections::WRITE_SCOPE,explode(' ',$this->grant['scopes']),true),
                'members'=>array_values(array_map(static fn($m)=>array_intersect_key($m,array_flip(['name','email','role'])),
                    array_filter($board['members'],static fn($m)=>$m['status']==='active'))),
                'sections'=>$board['state']['roadmapSections']],
            'tab_list'=>$this->listing($board,$args),
            'tab_get'=>$this->get($board,$args+['limit'=>5]),
            'tab_save'=>$this->save($board,$args),
        };
    }

    public static function definitions(): array {
        $string=['type'=>'string'];
        $boolean=['type'=>'boolean'];
        $integer=['type'=>'integer','minimum'=>0];
        $collection=['type'=>'string','enum'=>self::COLLECTIONS];
        $page=['limit'=>$integer,'offset'=>$integer];
        $fields=array_fill_keys(array_unique(array_merge(...array_values(self::FIELDS))),$string);
        $fields['blocked']=$boolean;
        $specs=[
            ['tab_overview','Read the signed-in Tab account, workspace version, active team members and roadmap sections.',[],[]],
            ['tab_list','Search or list Tab workspace items. Filters: assignee (email or me), stage (tasks), period (goals), sectionId (roadmap).',
                ['collection'=>$collection,'query'=>$string,'archived'=>$boolean,'assignee'=>$string,'stage'=>$string,
                    'period'=>$string,'sectionId'=>$string]+$page,['collection']],
            ['tab_get','Read one Tab item, its description and paginated discussion. Use a record ID from tab_list.',
                ['collection'=>$collection,'id'=>$string]+$page,['collection','id']],
            ['tab_activity','Read recent Tab activity. Pass the returned next cursor as before to see older events. Optionally filter by item ID.',
                ['id'=>$string,'before'=>$integer],[]],
            ['tab_save','Create or update a Tab board task or goal on explicit user instruction. Task stages: backlog, ready, progress, review, done. Goal types: quarter (YYYY-Qn), month (YYYY-MM), week (Monday YYYY-MM-DD). Use assignee email or me. For updates include the record ID and latest version. For creates omit ID. Use a unique requestId for each intended change and reuse it only on retry.',
                ['kind'=>['type'=>'string','enum'=>['task','goal']],'id'=>$string,'version'=>$integer,
                    'requestId'=>$string,'fields'=>['type'=>'object','properties'=>$fields,'additionalProperties'=>false]],['kind','requestId','fields']],
        ];
        return array_map(static fn($s)=>['name'=>$s[0],'description'=>$s[1],
            'inputSchema'=>['type'=>'object','properties'=>(object)$s[2],'required'=>$s[3],'additionalProperties'=>false],
            'annotations'=>['readOnlyHint'=>$s[0]!=='tab_save','destructiveHint'=>false,'idempotentHint'=>true,'openWorldHint'=>false]],$specs);
    }
}
