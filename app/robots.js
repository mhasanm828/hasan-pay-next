export default function robots(){const s=process.env.NEXT_PUBLIC_SITE_URL||'https://hasan-pay-next.vercel.app';
 return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/api/']},sitemap:s+'/sitemap.xml'};}
