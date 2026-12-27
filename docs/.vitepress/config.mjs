import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
    createInertiaUiDocsConfig,
    createInertiaUiSeoTransform,
    extractInertiaUiDescription,
    inertiaUiFontHead,
    inertiaUiHead,
} from '@inertiaui/docs-theme'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitepress'
import llmstxt from 'vitepress-plugin-llms'

import { docsSections } from './sections.mjs'

const production = process.env.NODE_ENV === 'production'

// The theme's config assumes inertiaui.com/{productSlug}/docs. This site lives at
// protone.media/open-source-docs/laravel-xss-protection, so production overrides the base, the output directory
// and the logo link. Local dev stays at "/".
const BASE_PATH = '/open-source-docs/laravel-xss-protection/'
const sharedConfig = createInertiaUiDocsConfig({
    productSlug: 'laravel-xss-protection',
    githubLink: 'https://github.com/protonemedia/laravel-xss-protection',
})
const DOCS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SITE_NAME = 'Laravel XSS Protection Documentation'
const SITE_TITLE_SUFFIX = 'Laravel XSS Protection'
const SITE_URL = 'https://protone.media/open-source-docs/laravel-xss-protection'
const SITE_BASE_URL = 'https://protone.media/open-source-docs/laravel-xss-protection'
const SITE_DESCRIPTION =
    'Middleware for Laravel PHP, Laravel Rust, and Laravel Go that sanitizes request input against cross-site scripting (XSS) and strips template tags from it.'
const OG_IMAGE = 'https://inertiaui.com/socialcard.jpeg'
const TWITTER_HANDLE = '@pascalbaljet'
const ARTICLE_DEPENDENCIES = 'PHP 8.3+ with Laravel 12 or 13, Rust 1.99+ with Laravel Rust 0.5, or Go 1.27+ with Laravel Go 0.4 through 0.7'

// `inertiaUiHead` adds an analytics script to production builds. Analytics stay off unless DOCS_ANALYTICS=1, so
// local builds and previews make no tracking requests. Google Fonts are a third-party request too, so they're
// behind DOCS_REMOTE_FONTS=1 (the theme falls back to system fonts). A deploy sets both.
const analytics = process.env.DOCS_ANALYTICS === '1'
const remoteFonts = analytics || process.env.DOCS_REMOTE_FONTS === '1'

function siteHead(entries) {
    if (analytics) {
        return inertiaUiHead(entries)
    }

    return remoteFonts ? [...entries, ...inertiaUiFontHead] : entries
}

// The Rust and Go examples in docs-examples/ compile with their `# ` setup lines, as rustdoc's do. Remove them before the site
// and the LLM exports read the page.
const hideSetupLines = {
    name: 'hide-setup-lines',
    enforce: 'pre',
    transform(code, id) {
        if (!id.endsWith('.md')) return null
        return code.replace(/^```(?:rust|go).*\n[\s\S]*?^```/gm, (fence) => fence.replace(/^#( .*)?\n/gm, ''))
    },
}

const sectionBySlug = new Map(
    docsSections.flatMap((section) => section.items.map(({ link }) => [link.slice(1), { name: section.name, url: `${SITE_URL}${section.canonicalPath}` }])),
)

const transformPageData = createInertiaUiSeoTransform({
    siteName: SITE_NAME,
    siteTitleSuffix: SITE_TITLE_SUFFIX,
    siteUrl: SITE_URL,
    siteBaseUrl: SITE_BASE_URL,
    siteDescription: SITE_DESCRIPTION,
    ogImage: OG_IMAGE,
    articleDependencies: ARTICLE_DEPENDENCIES,
    descriptionForPage(relativePath, fallback) {
        try {
            return extractInertiaUiDescription(fs.readFileSync(path.resolve(DOCS_ROOT, relativePath), 'utf-8'), fallback)
        } catch {
            return fallback
        }
    },
    sectionFor: (slug) => sectionBySlug.get(slug) ?? { name: 'Getting Started', url: `${SITE_URL}/introduction` },
})

export default defineConfig({
    ...sharedConfig,
    base: production ? BASE_PATH : '/',
    outDir: production ? './dist/open-source-docs/laravel-xss-protection' : './dist',
    title: SITE_NAME,
    titleTemplate: `:title - ${SITE_TITLE_SUFFIX}`,
    description: SITE_DESCRIPTION,
    lastUpdated: true,
    sitemap: {
        hostname: `${SITE_URL}/`,
    },
    head: siteHead([
        ['link', { rel: 'icon', type: 'image/svg+xml', href: `${production ? BASE_PATH : '/'}protone-block.svg` }],
        ['meta', { name: 'application-name', content: SITE_TITLE_SUFFIX }],
        ['meta', { property: 'og:type', content: 'website' }],
        ['meta', { property: 'og:site_name', content: SITE_NAME }],
        ['meta', { property: 'og:image', content: OG_IMAGE }],
        ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
        ['meta', { name: 'twitter:site', content: TWITTER_HANDLE }],
        ['meta', { name: 'twitter:image', content: OG_IMAGE }],
    ]),
    themeConfig: {
        ...sharedConfig.themeConfig,
        // The theme's InertiaUI logo is replaced by Protone Media's block mark, for both color schemes.
        logo: { src: '/protone-block.svg', alt: 'Protone Media' },
        logoLink: production ? `${BASE_PATH}introduction` : '/introduction',
        siteTitle: 'XSS Protection Documentation',
        sidebarMenuLabel: 'Content',

        nav: [
            {
                text: 'Other packages',
                items: [
                    { text: 'FFmpeg', link: 'https://github.com/protonemedia/laravel-rust-ffmpeg' },
                    { text: 'Cross Model Search', link: 'https://github.com/protonemedia/laravel-rust-cross-model-search' },
                    { text: 'XSS Protection', link: 'https://github.com/protonemedia/laravel-xss-protection' },
                ],
            },
            { text: 'Inertia UI', link: 'https://inertiaui.com' },
        ],

        sidebar: docsSections.map(({ name, items }) => ({ text: name, items })),
    },
    transformPageData,
    vite: {
        plugins: [hideSetupLines, llmstxt(), tailwindcss()],
    },
})
