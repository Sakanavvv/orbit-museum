mergeInto(LibraryManager.library,{
 OrbitLength:function(k){return window.payload[UTF8ToString(k)].byteLength;},
 OrbitCopy:function(k,p){var key=UTF8ToString(k);HEAPU8.set(window.payload[key],p);delete window.payload[key];},
 FlightFrame:function(t,n,d,v,x,y,z,mode,far,p){if(window.flightFrame)window.flightFrame(t,n,d,v,x,y,z,mode,far,p);},
 FlightMemory:function(gc,heap,used){window.orbitGC=gc;window.orbitHeap=heap;window.orbitUsed=used;window.wasmSize=HEAPU8.byteLength;},
 MuseumPin:function(id,x,y,z){if(window.pin) window.pin(id,x,y,z);},
 MuseumPosition:function(x,z,rise,yaw,focus){if(window.museumPose)window.museumPose(x,z,rise,yaw,focus);}
});
