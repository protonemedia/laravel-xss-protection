// Package snippets holds the snippet handler that the docs' route examples point at.
package snippets

import "go.laravel.com/web"

func Store(r *web.Request) *web.Response {
	return web.Text("stored")
}
