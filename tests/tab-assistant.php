<?php
declare(strict_types=1);

require_once __DIR__.'/../api/tab/assistant-tools.php';

$db=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
new LifeAccounts($db);
foreach ([[2,'iamichaelayomide@gmail.com','Owner'],[3,'arekeayomide@gmail.com','Member'],[4,'uninvited@example.com','Uninvited']] as [$id,$email,$name]) {
    $db->prepare('INSERT INTO life_account VALUES (?,NULL,?,?,?,?)')->execute([$id,$email,$name,'Africa/Lagos',LifeStore::now()]);
}
$team=new TabTeam($db);
$team->seed();
$team->join(2,'',true);
$oauth=new TabConnections($team);
$life=new LifeConnections($db);

function check(bool $condition,string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
function rejects(callable $work,int $status): void {
    try { $work(); } catch (LifeError $e) {
        check($e->status===$status,'Expected status '.$status.', got '.$e->status.': '.$e->getMessage());
        return;
    }
    throw new RuntimeException('Expected request to be denied');
}
function grant(LifeConnections $oauth,int $account,string $scopes,bool $write): array {
    $callback='https://example.com/callback';
    $client=$oauth->register(['redirect_uris'=>[$callback],'client_name'=>'Assistant test']);
    $verifier=str_repeat('z',64);
    $challenge=rtrim(strtr(base64_encode(hash('sha256',$verifier,true)),'+/','-_'),'=');
    $pending=$oauth->pending(['client_id'=>$client['client_id'],'redirect_uri'=>$callback,
        'response_type'=>'code','code_challenge_method'=>'S256','code_challenge'=>$challenge,'scope'=>$scopes]);
    parse_str(parse_url($oauth->decide($account,$pending,true,$write)['redirect'],PHP_URL_QUERY),$args);
    return $oauth->exchange(['grant_type'=>'authorization_code','code'=>$args['code'],'client_id'=>$client['client_id'],
        'redirect_uri'=>$callback,'code_verifier'=>$verifier]);
}
function joinMember(TabTeam $team): void {
    $invite=$team->mutate(2,$team->read(2)['version'],'member.invite',['email'=>'arekeayomide@gmail.com']);
    $team->join(3,explode('=',parse_url($invite['invitation']['url'],PHP_URL_FRAGMENT))[1],false);
}

rejects(fn()=>grant($oauth,4,'tab.read',false),401);
rejects(fn()=>grant($oauth,2,'life.read',false),400);
$personal=grant($life,4,'life.read',false);
rejects(fn()=>$oauth->authenticate('Bearer '.$personal['access_token']),401);
$readOnly=grant($oauth,2,'tab.read tab.write',false);
check($readOnly['scope']==='tab.read','Read-only consent does not grant write');
rejects(fn()=>$life->authenticate('Bearer '.$readOnly['access_token']),401);
$reader=new TabAssistantTools($team,$oauth->authenticate('Bearer '.$readOnly['access_token']));
check($reader->call('tab_overview',[])['canWrite']===false,'Read-only tool access');
rejects(fn()=>$reader->call('tab_save',['kind'=>'task','requestId'=>'read-request','fields'=>['title'=>'Denied']]),403);

joinMember($team);
$member=grant($oauth,3,'tab.read tab.write offline_access',true);
$bearer='Bearer '.$member['access_token'];
$writer=new TabAssistantTools($team,$oauth->authenticate($bearer));
$task=$writer->call('tab_save',['kind'=>'task','requestId'=>'save-my-task','fields'=>['title'=>'Shared task','stage'=>'review']]);
rejects(fn()=>$writer->call('tab_save',['kind'=>'task','id'=>$task['id'],'version'=>$task['version']-1,
    'requestId'=>'stale-version','fields'=>['title'=>'Do not overwrite']]),409);
rejects(fn()=>$writer->call('tab_save',['kind'=>'task','id'=>$task['id'],'version'=>$task['version'],
    'requestId'=>'done-request','fields'=>['stage'=>'done']]),403);
check($writer->call('tab_get',['collection'=>'tasks','id'=>$task['id']])['item']['title']==='Shared task','Failed changes did not alter the task');
$team->mutate(2,$team->read(2)['version'],'member.remove',['email'=>'arekeayomide@gmail.com']);
rejects(fn()=>$oauth->authenticate($bearer),401);
joinMember($team);
rejects(fn()=>$oauth->authenticate($bearer),401);
echo "Tab assistant consent, Life isolation, role checks, versioning, and membership revocation passed\n";
