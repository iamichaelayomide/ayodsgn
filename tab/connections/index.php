<?php
require_once __DIR__.'/../../api/life/bootstrap.php';
life_headers();
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f8f9fb">
    <title>AI connections · Tab</title>
    <link rel="stylesheet" href="/tab/tab.css?v=roadmap-items-1">
    <link rel="stylesheet" href="/tab/connections/connections.css?v=1">
</head>
<body class="connect-page">
<main class="connect-card tab-auth ai-connections">
    <a class="brand" href="/" aria-label="Back to Tab">tab<span>•</span></a>
    <h1 id="connections-heading">AI connections</h1>
    <p id="connections-status" role="status">Loading your connections…</p>
    <p id="connections-error" class="error" role="alert" hidden></p>
    <div id="connections-content"></div>
</main>
<script type="module" src="/tab/connections/connection.js?v=1"></script>
</body>
</html>
