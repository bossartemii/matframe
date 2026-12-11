<?php
// Dependency-free tests for the PHP helper: php tests/php/run.php
declare(strict_types=1);
require __DIR__ . '/../../php/src/MatFrame.php';

use MatFrame\MatFrame;

// PHP 7.4 has no str_contains / str_starts_with.
if (!function_exists('str_contains')) { function str_contains(string $h, string $n): bool { return $n === '' || strpos($h, $n) !== false; } }
if (!function_exists('str_starts_with')) { function str_starts_with(string $h, string $n): bool { return strncmp($h, $n, strlen($n)) === 0; } }

$failures = 0; $count = 0;
function check(string $name, bool $ok, string $detail = ''): void {
    global $failures, $count; $count++;
    echo ($ok ? "ok   " : "FAIL ") . $name . ($ok ? '' : "\n     " . $detail) . "\n";
    if (!$ok) $failures++;
}

$tag = MatFrame::tag('https://w.example.com/?a=1&b="x"', [
    'autoHeight' => true, 'lazy' => false, 'theme' => 'dark',
    'origin' => ['https://a.com', 'https://b.com'], 'timeout' => 8000, 'handshake' => 1,
    'title' => '<script>alert(1)</script>', 'id' => null,
]);
check('tag: escapes the URL', str_contains($tag, 'src="https://w.example.com/?a=1&amp;b=&quot;x&quot;"'), $tag);
check('tag: camelCase becomes kebab-case and true is a bare attribute', str_contains($tag, ' auto-height ') || str_contains($tag, ' auto-height>'), $tag);
check('tag: false and null are left out', !str_contains($tag, 'lazy') && !str_contains($tag, ' id'), $tag);
check('tag: arrays are joined with spaces', str_contains($tag, 'origin="https://a.com https://b.com"'), $tag);
check('tag: 1 on a flag is a bare attribute', (bool) preg_match('/ handshake[ >]/', $tag), $tag);
check('tag: escapes attribute values', str_contains($tag, 'title="&lt;script&gt;alert(1)&lt;/script&gt;"'), $tag);
check('tag: no raw <script> inside', substr_count($tag, '<script') === 0, $tag);

$inline = MatFrame::inline('<p onclick="x()">hi</p>', ['sandbox' => 'strict']);
check('inline: srcdoc is escaped', str_contains($inline, 'srcdoc="&lt;p onclick=&quot;x()&quot;&gt;hi&lt;/p&gt;"'), $inline);

$ssr = MatFrame::tag('https://w.example.com', ['auto-height' => true, 'ssr' => true, 'height' => 240]);
check('ssr: declarative shadow root with the skeleton', str_contains($ssr, '<template shadowrootmode="open"><style>') && str_contains($ssr, 'class="skel"'), $ssr);
check('ssr: height reserved, ssr/height not leaked as attributes', str_contains($ssr, 'style="height:240px"') && !str_contains($ssr, ' ssr') && !str_contains($ssr, ' height='), $ssr);
check('ssr off by default', !str_contains(MatFrame::tag('https://w.example.com'), '<template'));

$child = MatFrame::child(['https://site.com', '</script><x>']);
check('child: loads the library', str_starts_with($child, '<script src="https://cdn.jsdelivr.net/npm/matframe@'), $child);
check('child: origins cannot break out of the script', substr_count($child, '</script>') === 2, $child);

check('script: custom URL is escaped', MatFrame::script('/js/m.js?a=1&b=2') === '<script src="/js/m.js?a=1&amp;b=2"></script>');

try { MatFrame::tag('x', ['bad name' => 1]); check('rejects invalid attribute names', false, 'no exception'); }
catch (\InvalidArgumentException $e) { check('rejects invalid attribute names', true); }

echo "\n$count checks, $failures failed\n";
exit($failures ? 1 : 0);
