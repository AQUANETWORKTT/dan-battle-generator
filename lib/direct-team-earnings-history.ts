import {calculateTeamEarnings,type EarningsCreator,type EarningsAgency,type EarningsManager,type EarningsSettings} from './team-earnings';
export function directTeamMonthlyEarnings(sources:{creators:EarningsCreator[];agencyCreators:EarningsAgency;managers:EarningsManager[];automaticIncremental:number;month:string},settings:EarningsSettings){
 return teamMonthlyEarningsParts(sources,settings).directCents;
}
export function teamMonthlyEarningsParts(sources:Parameters<typeof directTeamMonthlyEarnings>[0],settings:EarningsSettings){
 const result=calculateTeamEarnings(sources.creators,sources.agencyCreators,sources.managers,settings,sources.automaticIncremental,sources.month);
 const owner=result.nodes.find(node=>node.key==='owner:Team Dan / James');
 return {directCents:owner?.corePayoutCents||0,managerSplitCents:owner?.splitPayoutCents||0,totalCents:owner?.payoutCents||0,nodes:result.nodes};
}
