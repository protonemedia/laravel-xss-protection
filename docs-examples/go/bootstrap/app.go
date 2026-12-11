// Package bootstrap configures the application that the docs examples belong to.
package bootstrap

import (
	xssprotection "github.com/protonemedia/laravel-go-xss-protection"
	laravel "go.laravel.com"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{xssprotection.New()},
	}
}
