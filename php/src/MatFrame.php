<?php
/*! MatFrame for PHP — https://github.com/bossartemii/matframe — MIT */

declare(strict_types=1);

namespace MatFrame;

/**
 * Server-side helpers that print <mat-frame> markup with every value escaped.
 *
 *   echo MatFrame::script();
 *   echo MatFrame::tag('https://widget.example.com', ['auto-height' => true, 'theme' => 'dark']);
 *   // in the embedded page:
 *   echo MatFrame::child(['https://your-site.com']);
 */
final class MatFrame
{
    public const VERSION = '0.1.7';
    public const CDN = 'https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.min.js';

    private const FLAGS = ['auto-height', 'lazy', 'handshake', 'debug'];

    /** <script> tag that loads the library. Pass your own URL to self-host it. */
    public static function script(?string $src = null): string
    {
        return '<script src="' . self::e($src ?? self::CDN) . '"></script>';
    }

    /**
     * A <mat-frame> element.
     * Options use the attribute names (or camelCase): auto-height, lazy, handshake, theme, origin, sandbox,
     * timeout, handshake-grace, min-height, max-height, call-timeout, title, allow, id, class...
     * true prints a bare attribute, false and null leave it out. Arrays (e.g. origin) are joined with spaces.
     */
    public static function tag(string $src, array $options = []): string
    {
        return self::element(['src' => $src] + $options);
    }

    /** Same as tag() but with inline HTML instead of a URL (srcdoc). */
    public static function inline(string $html, array $options = []): string
    {
        return self::element(['srcdoc' => $html] + $options);
    }

    /**
     * Options that are not attributes:
     *   'ssr'    => true  renders the skeleton in a declarative shadow root, visible before JavaScript runs
     *   'height' => 240   reserves the initial height in px (no layout shift)
     */
    private static function element(array $attrs): string
    {
        $ssr = !empty($attrs['ssr']);
        $height = $attrs['height'] ?? null;
        unset($attrs['ssr'], $attrs['height']);
        $html = '<mat-frame' . self::attributes($attrs);
        if ($height !== null && $height !== false) {
            $html .= ' style="height:' . max(0, (int) $height) . 'px"';
        }
        if (!$ssr) {
            return $html . '></mat-frame>';
        }
        if (!class_exists(__NAMESPACE__ . '\\Shadow')) {
            require_once __DIR__ . '/Shadow.php'; // without Composer's autoloader
        }
        return $html . ' state="loading"><template shadowrootmode="open">' . Shadow::HTML . '</template></mat-frame>';
    }

    /**
     * For the embedded page: loads the library and starts the child side.
     * $parentOrigins: the sites allowed to embed this page, e.g. ['https://your-site.com']. Empty = any.
     */
    public static function child(array $parentOrigins = [], ?string $src = null): string
    {
        $opts = json_encode(
            ['parentOrigins' => array_values($parentOrigins)],
            JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
        );
        return self::script($src) . '<script>MatFrame.child.init(' . $opts . ');</script>';
    }

    private static function attributes(array $attrs): string
    {
        $out = '';
        foreach ($attrs as $name => $value) {
            $name = self::kebab((string) $name);
            if (!preg_match('/^[a-z][a-z0-9-]*$/', $name)) {
                throw new \InvalidArgumentException("Invalid attribute name: $name");
            }
            if ($value === null || $value === false) {
                continue;
            }
            if ($value === true) {
                $out .= ' ' . $name;
                continue;
            }
            if (in_array($name, self::FLAGS, true) && ($value === '' || $value === 1 || $value === '1')) {
                $out .= ' ' . $name;
                continue;
            }
            if (is_array($value)) {
                $value = implode(' ', array_map('strval', $value));
            }
            $out .= ' ' . $name . '="' . self::e((string) $value) . '"';
        }
        return $out;
    }

    private static function kebab(string $name): string
    {
        return strtolower((string) preg_replace('/(?<!^)[A-Z]/', '-$0', $name));
    }

    private static function e(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
    }
}
