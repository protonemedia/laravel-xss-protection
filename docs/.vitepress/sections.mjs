// The pages of the sidebar, in order. This file imports nothing, so scripts may read it without loading the
// VitePress config and its plugins.
export const docsSections = [
    {
        name: 'Getting Started',
        canonicalPath: '/introduction',
        items: [
            { text: 'Introduction', link: '/introduction' },
            { text: 'Requirements', link: '/requirements' },
            { text: 'Installation', link: '/installation' },
            { text: 'Laravel PHP, Rust, and Go', link: '/laravel-php-rust-and-go' },
        ],
    },
    {
        name: 'Usage',
        canonicalPath: '/usage/middleware',
        items: [
            { text: 'Middleware', link: '/usage/middleware' },
            { text: 'Skipping Requests and Keys', link: '/usage/skipping' },
            { text: 'Cleaning Strings Directly', link: '/usage/cleaning-strings' },
        ],
    },
    {
        name: 'Configuration',
        canonicalPath: '/configuration/file-uploads',
        items: [
            { text: 'File Uploads', link: '/configuration/file-uploads' },
            { text: 'Template Echoes', link: '/configuration/template-echoes' },
            { text: 'Replacing Malicious Input', link: '/configuration/replacing-malicious-input' },
            { text: 'Terminating the Request', link: '/configuration/terminating-the-request' },
            { text: 'Events', link: '/configuration/events' },
            { text: 'Anti-XSS Options', link: '/configuration/anti-xss-options' },
        ],
    },
    {
        name: 'More',
        canonicalPath: '/testing',
        items: [
            { text: 'Testing', link: '/testing' },
            { text: 'Changelog and Support', link: '/support' },
        ],
    },
]
