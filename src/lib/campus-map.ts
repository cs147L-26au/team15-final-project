import type { SpotPin } from "./pickup-spots";

export const STANFORD_CENTER: [number, number] = [-122.1697, 37.4275];
export const CAMPUS_ZOOM = 13.8;
export const MAP_USER_AGENT = "Selli/1.0";
export type MapViewCommand = {
  sequence: number;
  kind: "campus" | "fit" | "spot";
  spotId?: string;
  /** Camera animation length; 0 when Reduce Motion is on. */
  duration?: number;
};
export type CampusMapUpdate = { pins: SpotPin[]; selectedId: string | null; command: MapViewCommand };

// The map HTML is local, but strings can originate in seller-entered data.
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) =>
    `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

/** MapTiler's street style, or its dark version in dark mode. */
export function mapStyleUrl(key: string, scheme: "light" | "dark" = "light"): string {
  const style = scheme === "dark" ? "streets-v2-dark" : "streets-v4";
  return `https://api.maptiler.com/maps/${style}/style.json?key=${encodeURIComponent(key)}`;
}

/** Expo Go fallback; the standalone/development build uses native MapLibre. */
export function campusMapHtml(key: string, scheme: "light" | "dark" = "light"): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link href="https://unpkg.com/maplibre-gl@5.6.1/dist/maplibre-gl.css" rel="stylesheet">
<style>
html,body,#map{margin:0;width:100%;height:100%;background:${scheme === "dark" ? "#1e2420" : "#edf0e9"};font-family:system-ui,sans-serif}
.pin{height:44px;min-width:44px;border:3px solid white;border-radius:24px;background:#111;color:white;font-weight:700;font-size:16px;box-shadow:0 2px 8px #0005;cursor:pointer}
.pin.selected{background:#1e6b37;outline:3px solid #1e6b3755}
#brand{position:absolute;left:8px;bottom:8px;z-index:4;background:#ffffffdd;border-radius:3px;padding:3px;line-height:0}
#brand img{width:88px;height:22px}.maplibregl-ctrl-attrib{font-size:10px!important;max-width:210px}
</style></head><body><div id="map" aria-label="Stanford campus pickup map"></div>
<a id="brand" href="https://www.maptiler.com/"><img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler"></a>
<script src="https://unpkg.com/maplibre-gl@5.6.1/dist/maplibre-gl.js" onerror="window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'error'}))"></script>
<script>
(function(){
 function send(value){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(value));}
 if(!window.maplibregl){send({type:'error'});return;}
 var map;
 try{map=new maplibregl.Map({container:'map',style:${scriptJson(mapStyleUrl(key, scheme))},center:${scriptJson(STANFORD_CENTER)},zoom:${CAMPUS_ZOOM},attributionControl:false});}
 catch(e){send({type:'error'});return;}
 map.addControl(new maplibregl.NavigationControl({showCompass:true}),'top-right');
 map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'<a href="https://www.maptiler.com/copyright/">© MapTiler</a> <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'}),'bottom-right');
 var markers=[],state=null,lastCommand=-1,loaded=false;
 function update(next){
  state=next;
  if(!loaded)return;
  markers.forEach(function(marker){marker.remove();});markers=[];
  next.pins.forEach(function(pin){
   var button=document.createElement('button');
   button.className='pin'+(pin.spotIds.indexOf(next.selectedId)!==-1?' selected':'');
   button.textContent=String(pin.itemCount);
   button.setAttribute('aria-label',pin.itemCount+(pin.itemCount===1?' item':' items')+' at '+pin.label);
   button.addEventListener('click',function(event){event.stopPropagation();send({type:'select',id:pin.spotIds[0]});});
   markers.push(new maplibregl.Marker({element:button}).setLngLat([pin.longitude,pin.latitude]).addTo(map));
  });
  var command=next.command;
  if(command.sequence===lastCommand)return;
  lastCommand=command.sequence;
  var d=typeof command.duration==='number'?command.duration:d;
  if(command.kind==='campus'){map.easeTo({center:${scriptJson(STANFORD_CENTER)},zoom:${CAMPUS_ZOOM},duration:d});return;}
  if(command.kind==='spot'){
   var pin=next.pins.find(function(p){return p.spotIds.indexOf(command.spotId)!==-1;});
   if(pin)map.easeTo({center:[pin.longitude,pin.latitude],zoom:16,duration:d});
   return;
  }
  if(next.pins.length===1){map.easeTo({center:[next.pins[0].longitude,next.pins[0].latitude],zoom:15,duration:d});}
  else if(next.pins.length>1){
   var bounds=new maplibregl.LngLatBounds();next.pins.forEach(function(p){bounds.extend([p.longitude,p.latitude]);});
   map.fitBounds(bounds,{padding:55,maxZoom:16,duration:d});
  }
 }
 window.selliMapUpdate=update;
 map.on('load',function(){loaded=true;if(state)update(state);send({type:'ready'});});
 map.on('error',function(){send({type:'error'});});
})();
</script></body></html>`;
}
