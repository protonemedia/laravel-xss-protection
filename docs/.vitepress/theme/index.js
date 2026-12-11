import { createInertiaUiTheme } from '@inertiaui/docs-theme'
import { useRoute, withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'

import './custom.css'
import '@inertiaui/docs-theme/base.css'

// Every page opens with a banner saying the Laravel Rust and Laravel Go packages are in beta.
const Layout = () =>
    h(DefaultTheme.Layout, null, {
        'layout-top': () =>
            h('div', { class: 'beta-banner', role: 'note' }, [
                h('strong', 'Beta'),
                h('span', 'XSS Protection for Laravel Rust and Laravel Go is in beta.'),
                h('span', { class: 'beta-banner-detail' }, 'Releases before 1.0 may include breaking changes.'),
                h('a', { href: withBase('/requirements#beta') }, 'Release status'),
            ]),
    })

export default createInertiaUiTheme(DefaultTheme, {
    codeGroupStorageKey: 'laravelXssProtectionCodeGroupTab',
    Layout,
    useRoute,
})
