// Logo click destination: logged in -> Dashboard, otherwise Home.
// Never logs out — logout only via the explicit Log Out button.
export function logoHref(user){return user?'/admin':'/';}
