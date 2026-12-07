'use strict';
// Separate registration choices; existing account login never creates a new user.
(function(W){
 const version='1.1-2026-12-07';
 W.unvrslLegalRegistrationFields=function(){
  return '<fieldset id="legalRegistration" style="border:1px solid var(--line);border-radius:16px;margin:16px 0;padding:13px;min-width:0"><legend style="font-size:13px;color:var(--muted)">Документы при регистрации</legend>'+
  [['legalTerms','Принимаю','Пользовательское соглашение','terms'],['legalPrivacy','Ознакомился с','политикой обработки персональных данных','privacy'],['legalConsent','Даю отдельное','согласие на обработку персональных данных','consent']].map(([id,lead,title,anchor])=>'<div style="display:flex;align-items:flex-start;gap:10px;margin:9px 0;line-height:1.45;font-size:14px"><input id="'+id+'" type="checkbox" required style="width:20px;height:20px;flex:0 0 20px;margin:2px 0;accent-color:var(--accent)"><label for="'+id+'" style="flex:1;min-width:0">'+lead+' <a href="./legal.html#'+anchor+'" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;text-underline-offset:3px">'+title+'</a></label></div>').join('')+
  '<p class="muted small" style="margin:10px 0 0">Сведения о здоровье, реклама и публикация результатов не входят в это согласие. Документы требуют окончательного утверждения оператором.</p></fieldset>';
 };
 W.unvrslLegalOtpOptions=function(redirect){
  const registration=!!document.getElementById('legalRegistration');
  if(!registration)return {emailRedirectTo:redirect,shouldCreateUser:false};
  const ids=['legalTerms','legalPrivacy','legalConsent'];
  if(!ids.every(id=>document.getElementById(id)?.checked===true)){W.toast('Подтверди каждый документ отдельно');return null}
  return {emailRedirectTo:redirect,shouldCreateUser:true,data:{unvrsl_legal_registration:{document_version:version,terms_accepted:true,privacy_read:true,personal_data_consent:true,accepted_at_client:new Date().toISOString(),method:'registration_checkboxes'}}};
 };
})(window);
