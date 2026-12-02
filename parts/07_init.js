/* boot the shell after every module has registered its hooks */
(function(){
  function go(){ SK.init(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
