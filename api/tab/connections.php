<?php
declare(strict_types=1);

require_once __DIR__.'/../planner/oauth.php';
require_once __DIR__.'/team.php';

/** A separate OAuth issuer for the Tab workspace. */
final class TabConnections extends LifeConnections {
    public const ORIGIN = 'https://tab.ayodsgn.com';
    public const RESOURCE = self::ORIGIN.'/api/tab/assistant/';
    public const READ_SCOPE = 'tab.read';
    public const WRITE_SCOPE = 'tab.write';
    public const SCOPES = [self::READ_SCOPE, self::WRITE_SCOPE, 'offline_access'];
    protected const TABLE_PREFIX = 'tab_oauth_';

    public function __construct(public readonly TabTeam $team) {
        parent::__construct($team->db);
    }

    protected function credential(int $account): string {
        try {
            $member = $this->team->member($account);
        } catch (LifeError $e) {
            if ($e->status !== 403) throw $e;
            throw new LifeError('This Tab membership is no longer active.',401);
        }
        $query = $this->db->prepare("SELECT MAX(event_no) FROM tab_event WHERE workspace=? AND kind='member.join' AND item_id=?");
        $query->execute([$this->team->workspace,$member['email']]);
        return hash('sha256', parent::credential($account).'|'.$this->team->workspace.'|'.$query->fetchColumn());
    }
}

function tab_connection_route(TabTeam $team, int $account, string $action, array $input): never {
    if (($_SERVER['HTTP_HOST']??'')!=='tab.ayodsgn.com') throw new LifeError('Use the Tab workspace origin.',403);
    $team->member($account);
    $connections = new TabConnections($team);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'GET' && $action === 'connections.list') {
        life_json(['connections'=>$connections->list($account),'endpoint'=>TabConnections::RESOURCE]);
    }
    $id = LifeStore::text($input['id']??'',32,true);
    if ($method === 'GET' && $action === 'connections.request') {
        $request = $connections->pendingInfo($id);
        life_json(['name'=>$request['client_name'],'callbackHost'=>parse_url($request['redirect_uri'],PHP_URL_HOST),
            'scopes'=>explode(' ',$request['scope'])]);
    }
    if ($method === 'POST' && $action === 'connections.authorize') {
        if (!is_bool($input['allow']??null) || !is_bool($input['write']??null)) {
            throw new LifeError('Choose whether to allow the connection.',400);
        }
        life_json($connections->decide($account,$id,$input['allow'],$input['write']));
    }
    if ($method === 'POST' && $action === 'connections.revoke') {
        $connections->revoke($account,$id);
        life_json(['ok'=>true]);
    }
    throw new LifeError('Unknown connection action.',404);
}
