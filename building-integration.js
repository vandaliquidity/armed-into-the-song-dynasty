'use strict';
const COMPOUND_BUILDINGS={forge:'smithy',clinic:'hosp',barracks:'yard',granary:'granary',workshop:'fire'};
function compoundSync(){if(!CG?.T?.[HOME]||!CAMP?.bld)return;const s=CG.T[HOME];if(!CG.compoundLegacy)CG.compoundLegacy=Object.fromEntries(Object.keys(COMPOUND_BUILDINGS).map(k=>[k,CAMP.bld[k]||0]));
 if(!CG.compoundMapped){for(const [old,key]of Object.entries(COMPOUND_BUILDINGS))s.bld[key]=Math.max(s.bld[key]||0,CG.compoundLegacy[old]||0);CG.compoundMapped=true;}
 for(const [old,key]of Object.entries(COMPOUND_BUILDINGS))CAMP.bld[old]=Math.max(CG.compoundLegacy[old]||0,Math.min(2,s.bld[key]||0));
}
for(const name of ['campRefresh','campLoad','campStart']){const old=window[name];window[name]=function(){const r=old.apply(this,arguments);compoundSync();return r;};}
{const old=startBattle;startBattle=function(){compoundSync();return old.apply(this,arguments);};}
