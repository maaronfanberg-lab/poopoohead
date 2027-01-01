const frequencies=[30,45,60,90,125,250,500,1000,2000,4000,8000,16000];
$('eqControls').innerHTML=frequencies.map((f,i)=>'<div class="control"><label for="eq'+i+'">'+(f>=1000?f/1000+' kHz':f+' Hz')+' <output id="eqv'+i+'">0.0 dB</output></label><input id="eq'+i+'" type="range" min="-9" max="6" step=".5" value="0"></div>').join('');
function applyTone(){let h=val('harmonic'),f=val('bassFreq');$('harmonicVal').value=h+'%';$('bassFreqVal').value=f+' Hz';if(graphExtra){smooth(graphExtra.harmMix.gain,h/100*.32);smooth(graphExtra.bassLP.frequency,f)}frequencies.forEach((_,i)=>{let v=val('eq'+i);$('eqv'+i).value=v.toFixed(1)+' dB';if(graphExtra)smooth(graphExtra.eq[i].gain,v)})}
['harmonic','bassFreq',...frequencies.map((_,i)=>'eq'+i)].forEach(k=>$(k).oninput=applyTone);
$('eqReset').onclick=()=>{frequencies.forEach((_,i)=>$('eq'+i).value=0);applyTone()};
applyTone();applyMode();
