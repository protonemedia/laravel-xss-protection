// Package accounts holds the account handler that the docs' route examples point at.
package accounts

import "go.laravel.com/web"

func Store(r *web.Request) *web.Response {
	return web.Text("stored")
}
