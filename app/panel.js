'use strict';
function toggleSearch(){
  const open=$('sidebarSearch').hidden;
  $('sidebarSearch').hidden=!open;
  $('searchToggle').setAttribute('aria-expanded',String(open));
  if(open)$('query').focus();
}
