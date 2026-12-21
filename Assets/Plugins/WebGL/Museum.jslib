mergeInto(LibraryManager.library,{
 MuseumPin:function(id,x,y,z){if(window.pin) window.pin(id,x,y,z);},
 MuseumPosition:function(x,z,rise,yaw,focus){if(window.museumPose)window.museumPose(x,z,rise,yaw,focus);}
});
