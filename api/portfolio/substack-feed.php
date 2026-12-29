<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); echo '{"error":"Method not allowed"}'; exit; }
$context = stream_context_create(['http'=>['method'=>'GET','timeout'=>6,'follow_location'=>0,'header'=>"Accept: application/rss+xml\r\nUser-Agent: AyoPortfolioFeed/1.0\r\n"]]);
$xml = @file_get_contents('https://michaelthestar.substack.com/feed', false, $context, 0, 2000000);
if (!$xml || !function_exists('simplexml_load_string')) { http_response_code(503); echo '{"error":"Feed temporarily unavailable"}'; exit; }
libxml_use_internal_errors(true);
$doc = simplexml_load_string($xml, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOCDATA);
if (!$doc || !isset($doc->channel)) { http_response_code(503); echo '{"error":"Feed temporarily unavailable"}'; exit; }
$posts = [];
foreach ($doc->channel->item as $item) {
 $url = trim((string)$item->link);
 $title = trim(strip_tags((string)$item->title));
 if (!$title || strpos($url,'https://michaelthestar.substack.com/')!==0) continue;
 $date = strtotime((string)$item->pubDate);
 $posts[] = ['title'=>$title,'url'=>$url,'date'=>$date===false?'':gmdate('M d, Y',$date),'description'=>substr(trim(strip_tags((string)$item->description)),0,170),'cover'=>(string)($item->enclosure['url']??'')];
 if (count($posts)>=12) break;
}
header('Cache-Control: public, max-age=600, stale-while-revalidate=3600');
echo json_encode(['posts'=>$posts], JSON_INVALID_UTF8_SUBSTITUTE | JSON_UNESCAPED_SLASHES);
