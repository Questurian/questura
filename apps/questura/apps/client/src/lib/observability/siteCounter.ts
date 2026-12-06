/**
 * Cloudflare Web Analytics, the visitor count the studio dashboard reads.
 *
 * Cloudflare used to add its counter to every page by itself, which counted
 * the owner's own browsing as readers. The site now adds it instead, and
 * leaves it out where it should not count:
 *
 * - on a device marked as the owner's: open any page with `?me` once and that
 *   browser is remembered (`localStorage`, key `qv-own`); `?me=off` undoes it.
 *   A short note at the bottom of the page confirms either way.
 * - anywhere but questurian.com itself (localhost, the studio preview, a
 *   *.workers.dev copy), so local work never shows up as visitors.
 *
 * The token is public by nature: Cloudflare printed it in every page before.
 * Storage that is blocked or full means the reader is counted, never hidden.
 * Dependency-free and inline so it runs on the first load, before hydration;
 * the beacon itself follows client-side navigation (`spa`).
 */

export const SITE_COUNTER_TOKEN = '9d2f46e45103440f9175d91b9424a37a'
export const OWN_DEVICE_KEY = 'qv-own'
export const COUNTED_HOSTS = ['questurian.com', 'www.questurian.com']
export const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js'

const NOTE_ON = "This device is marked as yours: your visits won't count as readers."
const NOTE_OFF = 'This device counts as a reader again.'

export const SITE_COUNTER_SCRIPT = `(function(){
var own=false,said=null;
try{
var m=/[?&]me(?:=([^&#]*))?(?:[&#]|$)/.exec(location.search);
if(m){if(m[1]==="off"){localStorage.removeItem("${OWN_DEVICE_KEY}");said=${JSON.stringify(NOTE_OFF)}}else{localStorage.setItem("${OWN_DEVICE_KEY}","1");said=${JSON.stringify(NOTE_ON)}}}
own=localStorage.getItem("${OWN_DEVICE_KEY}")==="1";
}catch(e){}
if(said){document.addEventListener("DOMContentLoaded",function(){var n=document.createElement("div");n.setAttribute("role","status");n.textContent=said;n.style.cssText="position:fixed;left:12px;bottom:12px;z-index:2147483647;max-width:320px;padding:10px 14px;background:#F4F4F2;color:#1a1a1a;border:1px solid #1a1a1a;font:14px/1.4 system-ui,sans-serif";document.body.appendChild(n);setTimeout(function(){n.remove()},8000)})}
if(own||${JSON.stringify(COUNTED_HOSTS)}.indexOf(location.hostname)<0)return;
var b=document.createElement("script");b.defer=true;b.src="${BEACON_SRC}";
b.setAttribute("data-cf-beacon",'{"token":"${SITE_COUNTER_TOKEN}","spa":true}');
document.head.appendChild(b);
})()`
