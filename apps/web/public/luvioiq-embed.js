var LuvioIQEmbed=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});function t(e){let t=e.replace(`#`,``),n=t.length===3?t.split(``).map(e=>e+e).join(``):t.padEnd(6,`0`).slice(0,6),r=parseInt(n,16);return[(r>>16&255)/255,(r>>8&255)/255,(r&255)/255,1]}function n(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function r(){if(typeof customElements<`u`&&customElements.get(`model-viewer`)||document.querySelector(`script[data-luvioiq-mv="true"]`))return;let e=document.createElement(`script`);e.type=`module`,e.src=`https://unpkg.com/@google/model-viewer@4.4.0/dist/model-viewer.min.js`,e.setAttribute(`data-luvioiq-mv`,`true`),document.head.appendChild(e)}var i=new Set([`inter`,`system-ui`,`sans-serif`,`serif`,`monospace`,`arial`,`helvetica`]);function a(e){if(!e||typeof document>`u`)return;let t=e.trim();if(!t||i.has(t.toLowerCase()))return;let n=t.toLowerCase().replace(/[^a-z0-9]+/g,`-`);if(document.querySelector(`link[data-luvioiq-font="${n}"]`))return;let r=document.createElement(`link`);r.rel=`stylesheet`,r.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(t).replace(/%20/g,`+`)}:wght@400;500;600;700&display=swap`,r.setAttribute(`data-luvioiq-font`,n),document.head.appendChild(r)}var o=class extends HTMLElement{shadow;activeTourStep=0;activeCarouselIdx=0;activeSocialSlide=0;trackedView=!1;fomoIdx=0;fomoDismissed=!1;fomoTimer=null;activeSwatchHex=``;payload=null;static get observedAttributes(){return[`data-type`,`data-id`,`data-slug`,`workspace-slug`,`project-slug`,`studio-type`,`layout`,`data-layout`,`api-base`,`data-api-base`,`data-script-src`]}constructor(){super(),this.shadow=this.attachShadow({mode:`open`})}connectedCallback(){this.loadAndRender()}disconnectedCallback(){this.fomoTimer!==null&&(window.clearInterval(this.fomoTimer),this.fomoTimer=null)}attributeChangedCallback(){this.isConnected&&this.loadAndRender()}resolveType(){let e=this.getAttribute(`data-type`)||this.getAttribute(`studio-type`)||`testimonials`;return e===`tour`||e===`product_tour`?`tour`:e===`3d`||e===`3d_ar`?`3d`:e===`social`||e===`carousel`?`social`:e===`video`||e===`faceless_reel`?`video`:`testimonials`}resolveId(){return this.getAttribute(`data-id`)||this.getAttribute(`data-slug`)||this.getAttribute(`workspace-slug`)||this.getAttribute(`project-slug`)||`luvioiq-hq`}resolveApiBase(){let e=(this.getAttribute(`data-api-base`)||this.getAttribute(`api-base`)||``).replace(/\/$/,``);if(e)return e;let t=this.getAttribute(`data-script-src`)||``;if(t&&typeof window<`u`)try{let e=new URL(t,window.location.href);return e.origin===window.location.origin?``:e.hostname===`cdn.luvioiq.com`||e.hostname===`app.luvioiq.com`?`https://api.luvioiq.com`:e.origin}catch{return``}return``}resolveAppOrigin(){let e=this.getAttribute(`data-script-src`)||``;if(e&&typeof window<`u`)try{let t=new URL(e,window.location.href);return t.hostname===`cdn.luvioiq.com`?`https://app.luvioiq.com`:t.origin}catch{return window.location.origin}return typeof window<`u`?window.location.origin:``}resolveMediaUrl(e){if(!e)return``;if(e.startsWith(`http://`)||e.startsWith(`https://`)||e.startsWith(`data:`)||e.startsWith(`blob:`))return e;let t=this.resolveApiBase();return e.startsWith(`/api/`)?t?`${t}${e}`:e:e.startsWith(`/`)?`${this.resolveAppOrigin()}${e}`:e}loadError=``;async loadAndRender(){let e=this.resolveType(),t=this.resolveId(),n=this.resolveApiBase();this.loadError=``,e===`3d`&&r(),this.renderLoading();let i=e===`tour`?`${n}/api/v1/public/tours/${encodeURIComponent(t)}`:e===`3d`?`${n}/api/v1/public/3d/${encodeURIComponent(t)}`:e===`social`?`${n}/api/v1/public/social/${encodeURIComponent(t)}`:e===`video`?`${n}/api/v1/public/videos/${encodeURIComponent(t)}`:`${n}/api/v1/public/embeds/${encodeURIComponent(t)}`;try{let n=await fetch(i);n.ok?(this.payload=await n.json(),!this.trackedView&&this.getAttribute(`data-preview`)!==`demo`&&(this.trackedView=!0,this.trackEvent(e,t,`view`))):this.getAttribute(`data-preview`)===`demo`?this.payload=this.fallbackPayload(t,e):(this.payload=null,this.loadError=n.status===404?`No published ${e} widget found for "${t}".`:`Unable to load widget (HTTP ${n.status}).`)}catch{this.getAttribute(`data-preview`)===`demo`?this.payload=this.fallbackPayload(t,e):(this.payload=null,this.loadError=`Could not connect to LuvioIQ API to load "${t}".`)}this.payload?.brandKit&&(a(this.payload.brandKit.headingFont),a(this.payload.brandKit.bodyFont)),this.setupFomoTimer(),this.render()}setupFomoTimer(){this.fomoTimer!==null&&(window.clearInterval(this.fomoTimer),this.fomoTimer=null);let e=this.getAttribute(`data-layout`)||this.getAttribute(`layout`)||`bento`,t=this.payload?.testimonials??[];this.resolveType()===`testimonials`&&e===`fomo`&&t.length>1&&(this.fomoTimer=window.setInterval(()=>{this.fomoDismissed||(this.fomoIdx=(this.fomoIdx+1)%t.length,this.render())},6e3))}trackEvent(e,t,n){if(this.getAttribute(`data-preview`)===`demo`)return;let r=this.resolveApiBase();try{fetch(`${r}/api/v1/public/events`,{method:`POST`,headers:{"Content-Type":`application/json`},keepalive:!0,body:JSON.stringify({workspaceSlug:this.payload?.workspace?.slug||``,widgetType:e,targetSlug:t,eventName:n})}).catch(()=>void 0)}catch{}}fallbackPayload(e,t){return{workspace:{name:`LuvioIQ`,slug:e},brandKit:{primaryColor:`#2563EB`,secondaryColor:`#10B981`,bgColor:`#0A0A0B`,textColor:`#FAFAFA`,headingFont:`Plus Jakarta Sans`,bodyFont:`Inter`},plan_tier:`free`,showPoweredBy:!0,testimonials:t===`testimonials`?[{id:`1`,authorName:`Elena Vance`,authorRole:`VP of Growth`,authorCompany:`Northstar Cloud`,rating:5,content:`Replacing static screenshots with interactive proof lifted demo conversion by 38%.`},{id:`2`,authorName:`Rohan Mehta`,authorRole:`Founder`,authorCompany:`Kinetix Hardware`,rating:5,content:`Zero CSS clashes on our storefront and higher buyer engagement.`},{id:`3`,authorName:`Clara Lindqvist`,authorRole:`Head of Content`,authorCompany:`NordicPay`,rating:5,content:`Every creative stays strictly on-brand with minimal manual effort.`}]:void 0,tour:t===`tour`?{id:`tour-1`,title:`Interactive Walkthrough`,slug:e,frame_style:`browser`,steps:[{id:`s1`,x_percent:28,y_percent:36,zoom_scale:1.3,title:`Revenue Overview`,description:`Track retention and expansion metrics in real time.`,cta_text:`Next step`},{id:`s2`,x_percent:68,y_percent:58,zoom_scale:1.4,title:`Cohort Filter`,description:`Compare segments side by side.`,cta_text:`Restart`}]}:void 0,showcase3d:t===`3d`?{id:`sc-1`,title:`Interactive 3D Product`,slug:e,modelUrl:`https://modelviewer.dev/shared-assets/models/Astronaut.glb`,variant:`split_ecommerce`,price_label:`$1,290`,buy_now_url:`#`,color_swatches:[{name:`Titanium`,hex:`#94A3B8`},{name:`Cobalt`,hex:`#2563EB`}],hotspots:[{position:`0.02m 1.62m 0.22m`,normal:`0m 1m 0m`,label:`Optical Visor`,detail:`Protective optical polycarbonate shield`}]}:void 0}}renderLoading(){(this.getAttribute(`data-layout`)||this.getAttribute(`layout`)||`bento`)===`fomo`?this.shadow.innerHTML=``:this.shadow.innerHTML=`
      <style>
        :host { display: block; container-type: inline-size; }
        .sc-skeleton {
          padding: 20px;
          border-radius: 8px;
          background: #111113;
          border: 1px solid #27272a;
        }
        .sc-bar {
          height: 14px;
          border-radius: 4px;
          background: #27272a;
          margin-bottom: 10px;
        }
      </style>
      <div class="sc-skeleton">
        <div class="sc-bar" style="width:38%"></div>
        <div class="sc-bar" style="width:100%;height:96px;margin-bottom:0"></div>
      </div>
    `}render(){if(!this.payload){this.loadError&&(this.shadow.innerHTML=`
          <style>
            :host { all: initial; display: block; font-family: system-ui, -apple-system, sans-serif; }
            .sc-err {
              padding: 16px;
              border-radius: 8px;
              border: 1px solid #27272A;
              background: #111113;
              color: #A1A1AA;
              font-size: 12px;
            }
          </style>
          <div class="sc-err">${n(this.loadError)}</div>
        `);return}let e=this.resolveType(),{workspace:r,brandKit:i,testimonials:a=[],tour:o,showcase3d:s,socialDeck:c,video:l,plan_tier:u,showPoweredBy:d}=this.payload,f=this.getAttribute(`data-layout`)||this.getAttribute(`layout`)||`bento`,p=i.primaryColor||`#2563EB`,m=i.secondaryColor||`#10B981`,h=i.bgColor||`#0A0A0B`,g=i.textColor||`#FAFAFA`,_=i.headingFont||`Plus Jakarta Sans`,v=i.bodyFont||`Inter`,y=u?u===`free`:d!==!1;if(e===`testimonials`&&f===`fomo`){if(this.fomoDismissed||a.length===0){this.shadow.innerHTML=``;return}let e=a[this.fomoIdx%a.length];this.shadow.innerHTML=`
        <style>
          :host {
            all: initial;
            font-family: "${n(v)}", system-ui, -apple-system, sans-serif;
          }
          * { box-sizing: border-box; }
          .sc-fomo {
            position: fixed;
            left: 20px;
            bottom: 20px;
            z-index: 999999;
            width: min(340px, calc(100vw - 40px));
            background: #111113;
            color: #fafafa;
            border: 1px solid #27272a;
            border-radius: 8px;
            padding: 14px 16px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
          }
          .sc-fomo-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .sc-fomo-stars { color: #fbbf24; font-size: 12px; letter-spacing: 1px; }
          .sc-fomo-close {
            background: transparent;
            border: none;
            color: #71717a;
            font-size: 16px;
            line-height: 1;
            cursor: pointer;
            padding: 2px 4px;
          }
          .sc-fomo-close:hover { color: #fafafa; }
          .sc-fomo-quote {
            margin: 8px 0 0;
            font-size: 12.5px;
            line-height: 1.5;
            color: #e4e4e7;
          }
          .sc-fomo-meta {
            margin-top: 8px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            font-size: 11px;
            color: #a1a1aa;
          }
          .sc-fomo-author { font-weight: 600; color: #ffffff; }
        </style>
        <aside class="sc-fomo" role="status" aria-live="polite">
          <div class="sc-fomo-top">
            <span class="sc-fomo-stars">${`★`.repeat(Math.max(1,Math.min(5,e.rating)))}</span>
            <button class="sc-fomo-close" data-fomo-close="true" aria-label="Close">×</button>
          </div>
          <p class="sc-fomo-quote">“${n(e.content)}”</p>
          <div class="sc-fomo-meta">
            <span><span class="sc-fomo-author">${n(e.authorName)}</span> · ${n(e.authorCompany||e.authorRole)}</span>
            ${y?`<a href="https://luvioiq.com" target="_blank" rel="noreferrer" style="color:#71717a;text-decoration:none">LuvioIQ</a>`:``}
          </div>
        </aside>
      `,this.shadow.querySelector(`[data-fomo-close]`)?.addEventListener(`click`,()=>{this.fomoDismissed=!0,this.render()});return}let b=`
      <style>
        :host {
          display: block;
          container-type: inline-size;
          all: initial;
          --brand-primary: ${n(p)};
          --brand-secondary: ${n(m)};
          --brand-bg: ${n(h)};
          --brand-text: ${n(g)};
          --brand-font-heading: "${n(_)}", system-ui, -apple-system, sans-serif;
          --brand-font-body: "${n(v)}", system-ui, -apple-system, sans-serif;
          font-family: var(--brand-font-body);
        }
        * { box-sizing: border-box; }
        .sc-root {
          container-type: inline-size;
          background: var(--brand-bg);
          color: var(--brand-text);
          border: 1px solid #27272A;
          border-radius: 8px;
          padding: 16px;
          font-family: var(--brand-font-body);
        }
        @container (min-width: 560px) { .sc-root { padding: 20px; } }
        .sc-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid #27272A;
        }
        .sc-title {
          margin: 0;
          font-family: var(--brand-font-heading);
          font-size: 15px;
          font-weight: 600;
          color: var(--brand-text);
        }
        .sc-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
        @container (min-width: 560px) {
          .sc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .sc-bento-lead { grid-column: span 2; }
        }
        @container (min-width: 860px) {
          .sc-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        .sc-masonry { column-count: 1; column-gap: 12px; }
        @container (min-width: 560px) { .sc-masonry { column-count: 2; } }
        @container (min-width: 860px) { .sc-masonry { column-count: 3; } }
        .sc-masonry .sc-card { break-inside: avoid; margin-bottom: 12px; }
        .sc-marquee-viewport { overflow: hidden; width: 100%; position: relative; }
        .sc-marquee-track {
          display: flex;
          gap: 12px;
          width: max-content;
          animation: sc-marquee-scroll 28s linear infinite;
        }
        .sc-marquee-viewport:hover .sc-marquee-track { animation-play-state: paused; }
        @keyframes sc-marquee-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .sc-marquee-track .sc-card { width: 270px; flex: 0 0 auto; }
        .sc-video { width: 100%; max-height: 180px; border-radius: 6px; background: #000; object-fit: cover; margin-top: 8px; }
        .sc-avatar { width: 28px; height: 28px; border-radius: 9999px; object-fit: cover; border: 1px solid #27272A; flex-shrink: 0; }
        .sc-avatar-fallback {
          width: 28px; height: 28px; border-radius: 9999px; background: var(--brand-primary);
          color: #fff; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .sc-card-author-row { display: flex; align-items: center; gap: 8px; }
        .sc-checklist { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 12px; border-bottom: 1px solid #27272A; background: #0A0A0B; }
        .sc-check-tab {
          background: #18181b; color: #a1a1aa; border: 1px solid #27272A; border-radius: 999px;
          padding: 4px 10px; font-size: 11px; cursor: pointer;
        }
        .sc-check-tab[data-active="true"] {
          background: var(--brand-primary); color: #fff; border-color: var(--brand-primary);
        }
        .sc-card {
          background: #111113;
          border: 1px solid #27272A;
          border-radius: 8px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 12px;
        }
        .sc-stars { color: #fbbf24; font-size: 13px; letter-spacing: 2px; }
        .sc-quote { margin: 0; font-size: 13px; line-height: 1.55; color: #e4e4e7; }
        .sc-author { font-size: 12px; font-weight: 600; color: #ffffff; font-family: var(--brand-font-heading); }
        .sc-role { font-size: 11px; color: #a1a1aa; }
        .sc-btn {
          background: var(--brand-primary);
          color: #ffffff;
          border: none;
          border-radius: 6px;
          padding: 7px 14px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          text-decoration: none;
          display: inline-block;
        }
        .sc-nav-btn {
          background: #18181b;
          color: #e4e4e7;
          border: 1px solid #27272a;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 12px;
          cursor: pointer;
        }
        .sc-tour-frame {
          border: 1px solid #27272A;
          border-radius: 8px;
          overflow: hidden;
          background: #111113;
        }
        .sc-tour-stage {
          position: relative;
          height: 240px;
          overflow: hidden;
          background: #0A0A0B;
        }
        @container (min-width: 600px) { .sc-tour-stage { height: 340px; } }
        .sc-tour-layer {
          position: relative;
          width: 100%;
          height: 100%;
          transition: transform 0.45s ease-out;
          will-change: transform;
        }
        .sc-blur-box {
          position: absolute;
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          background: rgba(10, 10, 11, 0.25);
          border-radius: 4px;
          pointer-events: none;
        }
        .sc-pin {
          position: absolute;
          transform: translate(-50%, -50%);
          width: 26px;
          height: 26px;
          border-radius: 9999px;
          border: 2px solid #fff;
          background: var(--brand-primary);
          color: #fff;
          font-weight: 600;
          font-size: 12px;
          cursor: pointer;
        }
        .sc-tour-bar {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 10px;
          padding: 14px 16px;
          border-top: 1px solid #27272A;
          background: #111113;
        }
        @container (min-width: 520px) {
          .sc-tour-bar { flex-direction: row; align-items: center; justify-content: space-between; }
        }
        .sc-3d-split {
          display: grid;
          grid-template-columns: 1fr;
          border: 1px solid #27272A;
          border-radius: 8px;
          overflow: hidden;
        }
        @container (min-width: 640px) { .sc-3d-split { grid-template-columns: 7fr 5fr; } }
        .sc-swatches { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
        .sc-swatch-btn {
          width: 24px;
          height: 24px;
          border-radius: 9999px;
          border: 2px solid #27272A;
          cursor: pointer;
        }
        .sc-swatch-btn[data-active="true"] { border-color: #ffffff; }
        .sc-powered { margin-top: 14px; display: flex; justify-content: flex-end; }
        .sc-powered a { font-size: 11px; color: #71717a; text-decoration: none; }
        .sc-powered a:hover { color: #d4d4d8; }
      </style>
    `,x=(e,t=``)=>{let r=this.resolveMediaUrl(e.avatarUrl),i=this.resolveMediaUrl(e.videoUrl),a=(e.authorName||`A`).trim().charAt(0).toUpperCase();return`
      <article class="sc-card ${t}">
        <div>
          <div class="sc-stars">${`★`.repeat(Math.max(1,Math.min(5,e.rating)))}</div>
          ${i?`<video class="sc-video" src="${n(i)}" controls playsinline preload="metadata"></video>`:``}
          ${e.content?`<p class="sc-quote" style="margin-top:8px">“${n(e.content)}”</p>`:``}
        </div>
        <div class="sc-card-author-row">
          ${r?`<img class="sc-avatar" src="${n(r)}" alt="${n(e.authorName)}" />`:`<div class="sc-avatar-fallback">${n(a)}</div>`}
          <div>
            <div class="sc-author">${n(e.authorName)}</div>
            <div class="sc-role">${n(e.authorRole)}${e.authorCompany?` · ${n(e.authorCompany)}`:``}</div>
          </div>
        </div>
      </article>`},S=`${r?.name||`Customer`} Testimonials`,C=``;if(e===`tour`&&o){S=o.title;let e=o.steps||[],t=e[this.activeTourStep%Math.max(1,e.length)],r=t?Math.max(1,t.zoom_scale||1):1,i=t&&r>1?(50-t.x_percent)*.45:0,a=t&&r>1?(50-t.y_percent)*.45:0,s=(t?.blur_regions??[]).map(e=>`<div class="sc-blur-box" style="left:${Number(e.x_percent)}%;top:${Number(e.y_percent)}%;width:${Number(e.width_percent)}%;height:${Number(e.height_percent)}%"></div>`).join(``),c=o.frame_style===`checklist`?`<div class="sc-checklist">${e.map((t,r)=>`<button class="sc-check-tab" data-step-index="${r}" data-active="${r===this.activeTourStep%Math.max(1,e.length)?`true`:`false`}">${r+1}. ${n(t.title)}</button>`).join(``)}</div>`:``,l=this.resolveMediaUrl(t?.imageUrl),u=!!(t?.cta_url&&t.cta_url!==`#`);C=`
        <div class="sc-tour-frame" style="${o.frame_style===`mobile`?`max-width:360px;margin:0 auto;`:``}">
          ${o.frame_style===`browser`?`<div style="padding:8px 12px;border-bottom:1px solid #27272A;display:flex;gap:6px;background:#0A0A0B">
                   <span style="width:9px;height:9px;border-radius:99px;background:#3f3f46"></span>
                   <span style="width:9px;height:9px;border-radius:99px;background:#3f3f46"></span>
                   <span style="width:9px;height:9px;border-radius:99px;background:#3f3f46"></span>
                 </div>`:``}
          ${c}
          <div class="sc-tour-stage">
            <div class="sc-tour-layer" style="transform:translate3d(${i}%,${a}%,0) scale(${r})">
              ${l?`<img src="${n(l)}" alt="${n(t.title)}" style="width:100%;height:100%;object-fit:cover" />`:`<div style="width:100%;height:100%;padding:20px;display:grid;grid-template-columns:1fr 2fr;gap:12px">
                       <div style="border:1px solid #27272A;border-radius:6px;background:#111113"></div>
                       <div style="border:1px solid #27272A;border-radius:6px;background:#111113"></div>
                     </div>`}
              ${s}
              ${e.map((e,t)=>`<button class="sc-pin" data-step-index="${t}" style="left:${Number(e.x_percent)}%;top:${Number(e.y_percent)}%">${t+1}</button>`).join(``)}
            </div>
          </div>
          ${t?`<div class="sc-tour-bar">
                   <div>
                     <div class="sc-author">${this.activeTourStep+1}/${e.length} · ${n(t.title)}</div>
                     <div class="sc-role" style="margin-top:4px">${n(t.description)}</div>
                   </div>
                   <div style="display:flex;gap:8px;align-items:center">
                     ${u?`<a class="sc-nav-btn" style="text-decoration:none" href="${n(t.cta_url)}" target="_blank" rel="noopener noreferrer">${n(t.cta_text||`Learn more`)}</a>`:``}
                     <button class="sc-btn" data-next-step="true">${u?`Next Step`:n(t.cta_text||`Next`)}</button>
                   </div>
                 </div>`:``}
        </div>
      `}else if(e===`3d`&&s){S=s.title;let e=this.resolveMediaUrl(s.modelUrl)||`${this.resolveAppOrigin()}/models/studio-headphones.glb`,t=this.resolveMediaUrl(s.posterUrl),r=s.variant===`studio_light`?`#F4F4F5`:`#0A0A0B`,i=s.color_swatches??[];!this.activeSwatchHex&&i.length>0&&(this.activeSwatchHex=i[0].hex);let a=i.length>0?`<div class="sc-swatches">${i.map(e=>`<button class="sc-swatch-btn" data-swatch-hex="${n(e.hex)}" data-active="${this.activeSwatchHex===e.hex?`true`:`false`}" title="${n(e.name)}" style="background:${n(e.hex)}"></button>`).join(``)}</div>`:``,o=(s.hotspots||[]).map((e,t)=>`<button slot="hotspot-${t}" data-position="${n(e.position)}" data-normal="${n(e.normal||`0m 1m 0m`)}" style="border:1px solid #27272A;background:#111113;color:#fff;padding:4px 8px;border-radius:6px;font-size:11px">${n(e.label)}</button>`).join(``),c=`${this.resolveAppOrigin()}/view/3d/${encodeURIComponent(s.slug)}?ar=1`,l=`
        <div style="height:320px;background:${r};position:relative">
          <model-viewer
            id="sc-mv"
            src="${n(e)}"
            ${t?`poster="${n(t)}"`:``}
            alt="${n(s.title)}"
            ar
            ar-modes="webxr scene-viewer quick-look"
            camera-controls
            auto-rotate
            style="width:100%;height:100%"
          >${o}</model-viewer>
          <a href="${n(c)}" data-ar-open="true" target="_blank" rel="noopener noreferrer" style="position:absolute;right:10px;bottom:10px;background:rgba(17,17,19,0.85);color:#fff;border:1px solid #27272A;border-radius:6px;padding:4px 9px;font-size:11px;text-decoration:none">View in AR</a>
        </div>
      `,u=(s.hotspots||[]).length>0?`<div class="sc-role" style="margin-top:12px">${(s.hotspots||[]).map(e=>`• <strong style="color:#e4e4e7">${n(e.label)}</strong>: ${n(e.detail)}`).join(`<br/>`)}</div>`:``;C=s.variant===`split_ecommerce`?`<div class="sc-3d-split">
               ${l}
               <div style="padding:20px;background:#111113;display:flex;flex-direction:column;justify-content:space-between">
                 <div>
                   <div class="sc-title">${n(s.title)}</div>
                   ${s.price_label?`<div style="font-size:20px;font-weight:700;margin-top:8px">${n(s.price_label)}</div>`:``}
                   ${a}
                   ${u}
                 </div>
                 <a class="sc-btn" data-cta-track="true" style="text-align:center;margin-top:16px" href="${n(s.buy_now_url||`#`)}" target="_blank" rel="noreferrer">Buy Now</a>
               </div>
             </div>`:`<div style="border:1px solid #27272A;border-radius:8px;overflow:hidden">${l}</div>${a}${u}`}else if(e===`social`&&c){S=c.title||`Featured Carousel`;let e=c.slides||[],t=e[this.activeSocialSlide%Math.max(1,e.length)];C=t?`
          <div class="sc-card" style="max-width:440px;margin:0 auto;padding:24px;border-color:${p}44">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span style="background:${p};color:#fff;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase">${n(t.badge||`Highlight`)}</span>
              <span class="sc-role">${this.activeSocialSlide%e.length+1} / ${e.length}</span>
            </div>
            ${t.metricValue?`<div style="font-size:32px;font-weight:800;color:${p};margin-top:12px">${n(t.metricValue)} <span style="font-size:13px;font-weight:500;color:${g}">${n(t.metricLabel||``)}</span></div>`:``}
            <div style="font-size:18px;font-weight:700;margin-top:10px;color:${g}">${n(t.headline)}</div>
            <p class="sc-quote" style="margin-top:8px">${n(t.body)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding-top:12px;border-top:1px solid #27272A">
              <div style="display:flex;gap:6px">
                <button class="sc-nav-btn" data-social-prev="true">Prev</button>
                <button class="sc-nav-btn" data-social-next="true">Next</button>
              </div>
              <span style="font-size:12px;font-weight:600;color:${p}">${n(t.ctaText||`Learn more`)} →</span>
            </div>
          </div>
        `:`<div class="sc-role">No slides in carousel.</div>`}else if(e===`video`&&l){S=l.title||`Short-Form Video Reel`;let e=this.resolveMediaUrl(l.exportedUrl||l.bgMediaUrl),t=l.script_segments?.[0];C=`
        <div class="sc-card" style="max-width:340px;margin:0 auto;padding:14px">
          ${e?`<video class="sc-video" style="height:420px" src="${n(e)}" controls playsinline preload="metadata"></video>`:`<div style="height:320px;border-radius:8px;background:linear-gradient(145deg,#111113,${p}33);display:flex;align-items:center;justify-content:center;padding:24px;text-align:center">
                   <div>
                     <div style="font-size:16px;font-weight:700;color:#fff">${n(t?.text||l.title)}</div>
                     <div style="margin-top:10px;font-size:12px;color:#a1a1aa">${l.script_segments.length} timed captions ready</div>
                   </div>
                 </div>`}
        </div>
      `}else if(f===`carousel`&&a.length>0){let e=a[this.activeCarouselIdx%a.length];C=`
        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="sc-stars">${`★`.repeat(Math.max(1,Math.min(5,e.rating)))}</div>
            <div style="display:flex;gap:6px">
              <button class="sc-nav-btn" data-carousel-prev="true">Prev</button>
              <button class="sc-nav-btn" data-carousel-next="true">Next</button>
            </div>
          </div>
          ${e.videoUrl?`<video class="sc-video" src="${n(this.resolveMediaUrl(e.videoUrl))}" controls playsinline preload="metadata"></video>`:``}
          <p class="sc-quote" style="font-size:15px">“${n(e.content)}”</p>
          <div>
            <div class="sc-author">${n(e.authorName)}</div>
            <div class="sc-role">${n(e.authorRole)} · ${n(e.authorCompany)}</div>
          </div>
        </div>
      `}else C=f===`marquee`&&a.length>0?`<div class="sc-marquee-viewport"><div class="sc-marquee-track">${[...a,...a].map(e=>x(e)).join(``)}</div></div>`:f===`masonry`?`<div class="sc-masonry">${a.map(e=>x(e)).join(``)}</div>`:f===`minimal`?`<div class="sc-grid">${a.map(e=>x(e)).join(``)}</div>`:`<div class="sc-grid">${a.map((e,t)=>x(e,t===0?`sc-bento-lead`:``)).join(``)}</div>`;this.shadow.innerHTML=`
      ${b}
      <section class="sc-root">
        <header class="sc-header">
          <h3 class="sc-title">${n(S)}</h3>
        </header>
        ${C}
        ${y?`<div class="sc-powered"><a href="https://luvioiq.com" target="_blank" rel="noreferrer">Powered by LuvioIQ</a></div>`:``}
      </section>
    `,this.shadow.querySelectorAll(`[data-step-index]`).forEach(e=>{e.addEventListener(`click`,()=>{this.activeTourStep=Number(e.dataset.stepIndex??0),this.render()})});let w=this.shadow.querySelector(`[data-next-step]`);w&&o&&w.addEventListener(`click`,()=>{let e=o.steps||[];e.length>0&&(this.activeTourStep===e.length-1&&this.trackEvent(`tour`,this.resolveId(),`step_complete`),this.activeTourStep=(this.activeTourStep+1)%e.length,this.render())});let T=this.shadow.querySelector(`[data-social-prev]`),E=this.shadow.querySelector(`[data-social-next]`),D=c?.slides?.length??0;T&&D>0&&T.addEventListener(`click`,()=>{this.activeSocialSlide=(this.activeSocialSlide-1+D)%D,this.render()}),E&&D>0&&E.addEventListener(`click`,()=>{this.activeSocialSlide=(this.activeSocialSlide+1)%D,this.render()}),this.shadow.querySelectorAll(`video`).forEach(t=>{t.addEventListener(`play`,()=>this.trackEvent(e,this.resolveId(),`play`),{once:!0})}),this.shadow.querySelectorAll(`[data-ar-open]`).forEach(e=>{e.addEventListener(`click`,()=>this.trackEvent(`3d`,this.resolveId(),`ar_open`))}),this.shadow.querySelectorAll(`[data-cta-track]`).forEach(t=>{t.addEventListener(`click`,()=>this.trackEvent(e,this.resolveId(),`cta_click`))});let O=this.shadow.querySelector(`[data-carousel-prev]`),k=this.shadow.querySelector(`[data-carousel-next]`);O&&a.length>0&&O.addEventListener(`click`,()=>{this.activeCarouselIdx=(this.activeCarouselIdx-1+a.length)%a.length,this.render()}),k&&a.length>0&&k.addEventListener(`click`,()=>{this.activeCarouselIdx=(this.activeCarouselIdx+1)%a.length,this.render()});let A=this.shadow.getElementById(`sc-mv`);if(A){let e=()=>{let e=A.model?.materials?.[0]?.pbrMetallicRoughness;e&&this.activeSwatchHex&&e.setBaseColorFactor(t(this.activeSwatchHex))};A.addEventListener(`load`,e),e()}this.shadow.querySelectorAll(`[data-swatch-hex]`).forEach(e=>{e.addEventListener(`click`,()=>{let n=e.dataset.swatchHex||``;this.activeSwatchHex=n;let r=this.shadow.getElementById(`sc-mv`)?.model?.materials?.[0]?.pbrMetallicRoughness;r&&n&&r.setBaseColorFactor(t(n)),this.shadow.querySelectorAll(`[data-swatch-hex]`).forEach(e=>{e.setAttribute(`data-active`,e.dataset.swatchHex===n?`true`:`false`)})})})}};typeof customElements<`u`&&!customElements.get(`luvioiq-embed`)&&customElements.define(`luvioiq-embed`,o);function s(){let e=Array.from(document.querySelectorAll(`script[data-type][data-id]:not([data-luvioiq-mounted])`));for(let t of e){t.setAttribute(`data-luvioiq-mounted`,`true`);let e=document.createElement(`luvioiq-embed`),n=t.getAttribute(`data-type`)||`testimonials`,r=t.getAttribute(`data-id`)||``,i=t.getAttribute(`data-layout`)||t.getAttribute(`layout`),a=t.getAttribute(`data-api-base`)||t.getAttribute(`api-base`);e.setAttribute(`data-type`,n),e.setAttribute(`data-id`,r),i&&e.setAttribute(`data-layout`,i),a&&e.setAttribute(`data-api-base`,a),t.src&&e.setAttribute(`data-script-src`,t.src),t.parentNode?.insertBefore(e,t.nextSibling)}}return typeof document<`u`&&(document.readyState===`loading`?document.addEventListener(`DOMContentLoaded`,s):s()),e.LuvioIQEmbedElement=o,e})({});