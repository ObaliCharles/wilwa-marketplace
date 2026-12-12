import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import authAdmin from '@/lib/authAdmin';
import authRider from '@/lib/authRider';
import authSeller from '@/lib/authSeller';

const isAdminRoute = createRouteMatcher(['/admin(.*)']);
const isRiderRoute = createRouteMatcher(['/dashboard/rider(.*)']);
const isSellerRoute = createRouteMatcher(['/seller(.*)']);
const isSecondHandPrivateRoute = createRouteMatcher(['/second-hand/post(.*)', '/account/second-hand(.*)']);

export default clerkMiddleware(async (auth, req) => {
    const adminRoute = isAdminRoute(req);
    const riderRoute = isRiderRoute(req);
    const sellerRoute = isSellerRoute(req);
    const secondHandPrivateRoute = isSecondHandPrivateRoute(req);

    // API handlers perform their own authorization using getRequestUserId and
    // admin role checks. Middleware only needs to initialize Clerk for them.
    if (req.nextUrl.pathname.startsWith('/api/')) {
        await auth();
        return;
    }

    if (!adminRoute && !riderRoute && !sellerRoute && !secondHandPrivateRoute) {
        return;
    }

    const authResult = await auth();
    const { userId, sessionClaims } = authResult;
    const role = userId ? ((sessionClaims?.publicMetadata as any)?.role || (sessionClaims?.metadata as any)?.role) : undefined;

    if (secondHandPrivateRoute && !userId) {
        const signInUrl = new URL('/sign-in', req.url);
        signInUrl.searchParams.set('redirect_url', `${req.nextUrl.pathname}${req.nextUrl.search}`);
        return NextResponse.redirect(signInUrl);
    }

    if (!userId) {
        return;
    }

    const hasAdminAccess = adminRoute
        ? role === 'admin' || await authAdmin(userId)
        : false;
    const hasRiderAccess = riderRoute
        ? role === 'rider' || role === 'admin' || await authRider(userId)
        : false;
    const hasSellerAccess = sellerRoute
        ? role === 'seller' || role === 'admin' || await authSeller(userId)
        : false;

    if (adminRoute && !hasAdminAccess) {
        return NextResponse.redirect(new URL('/', req.url));
    }

    if (riderRoute && !hasRiderAccess) {
        return NextResponse.redirect(new URL('/', req.url));
    }

    if (sellerRoute && !hasSellerAccess) {
        return NextResponse.redirect(new URL('/', req.url));
    }
});

export const config = {
    matcher: [
        '/admin(.*)',
        '/seller(.*)',
        '/dashboard/rider(.*)',
        '/second-hand/post(.*)',
        '/account/second-hand(.*)',
        '/api/:path*',
    ],
};
