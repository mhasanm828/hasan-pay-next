import {json} from '../../../../lib/server/auth';
import {mailConfigured} from '../../../../lib/server/mail';
import {googleConfigured} from '../../../../lib/server/google';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Public feature flags so login/signup can show/hide Google button
// and forgot-password depending on env setup. No secrets here.
export async function GET(){
 return json({ok:true,mailEnabled:mailConfigured(),googleEnabled:googleConfigured()});
}
