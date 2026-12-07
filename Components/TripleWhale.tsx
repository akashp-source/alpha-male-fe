"use client";

import { preconnect, prefetchDNS } from "react-dom";
import Script from "next/script";

// Triple Whale pixel (TriplePixel v2.18), snippet as supplied by Triple Whale.
// It loads its tracker from config-security.com (Triple Whale's own domain).
const TRIPLE_PIXEL = `
window.TriplePixelData={TripleName:"www.alphamale.co.in",ver:"2.18",plat:"custom-msp",isHeadless:false},function(W,H,A,L,E,_,B,N){function O(U,T,P,H,R){void 0===R&&(R=!1),H=new XMLHttpRequest,P?(H.open("POST",U,!0),H.setRequestHeader("Content-Type","text/plain")):H.open("GET",U,!0),H.send(JSON.stringify(P||{})),H.onreadystatechange=function(){4===H.readyState&&200===H.status?(R=H.responseText,U.includes("/first")?eval(R):P||(N[B]=R)):(299<H.status||H.status<200)&&T&&!R&&(R=!0,O(U,T-1,P))}}if(N=window,!N[H+"sn"]){N[H+"sn"]=1,L=function(){return Date.now().toString(36)+"_"+Math.random().toString(36)};try{A.setItem(H,1+(0|A.getItem(H)||0)),(E=JSON.parse(A.getItem(H+"U")||"[]")).push({u:location.href,r:document.referrer,t:Date.now(),id:L()}),A.setItem(H+"U",JSON.stringify(E))}catch(e){}var i,m,p;A.getItem('"!nC\`')||(_=A,A=N,A[H]||(E=A[H]=function(t,e,a){return void 0===a&&(a=[]),"State"==t?E.s:(W=L(),(E._q=E._q||[]).push([W,t,e].concat(a)),W)},E.s="Installed",E._q=[],E.ch=W,B="configSecurityConfModel",N[B]=1,O("https://conf.config-security.com/model",5),i=L(),m=A[atob("c2NyZWVu")],_.setItem("di_pmt_wt",i),p={id:i,action:"profile",avatar:_.getItem("auth-security_rand_salt_"),time:m[atob("d2lkdGg=")]+":"+m[atob("aGVpZ2h0")],host:A.TriplePixelData.TripleName,plat:A.TriplePixelData.plat,url:window.location.href.slice(0,500),ref:document.referrer,ver:A.TriplePixelData.ver},O("https://api.config-security.com/event",5,p),O("https://api.config-security.com/first?host=www.alphamale.co.in&plat=custom-msp",5)))}}("","TriplePixel",localStorage);
`;

/**
 * Triple Whale order-confirmation ("Thank You" page) snippet. Used on
 * /order-success (cash on delivery) and /payment-success/[id] (online payment).
 */
export function TripleWhaleThankYou() {
    return (
        <Script
            id="triple-pixel-thank-you"
            src="https://api.config-security.com/first.js?host=www.alphamale.co.in&plat=custom-msp"
            strategy="afterInteractive"
        />
    );
}

export default function TripleWhale() {
    // <link rel="preconnect dns-prefetch" ... crossorigin> from the snippet.
    preconnect("https://api.config-security.com/", { crossOrigin: "anonymous" });
    preconnect("https://conf.config-security.com/", { crossOrigin: "anonymous" });
    prefetchDNS("https://api.config-security.com/");
    prefetchDNS("https://conf.config-security.com/");

    return (
        <Script id="triple-pixel" strategy="afterInteractive">
            {TRIPLE_PIXEL}
        </Script>
    );
}
