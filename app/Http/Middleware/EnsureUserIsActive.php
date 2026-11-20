<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Meldet Benutzer ab, die während einer laufenden Sitzung deaktiviert wurden.
 *
 * Der Login selbst prüft das schon (FortifyServiceProvider), aber eine offene
 * Sitzung oder ein Passkey-Login liefe sonst weiter.
 */
class EnsureUserIsActive
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && ! $user->is_active) {
            Auth::guard('web')->logout();

            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('status', __('Your account has been deactivated.'));
        }

        return $next($request);
    }
}
