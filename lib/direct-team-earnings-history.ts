import {calculateTeamEarnings,type EarningsCreator,type EarningsAgency,type EarningsManager,type EarningsSettings} from './team-earnings';
export function directTeamMonthlyEarnings(sources:{creators:EarningsCreator[];agencyCreators:EarningsAgency;managers:EarningsManager[];automaticIncremental:number;month:string},settings:EarningsSettings){
 const result=calculateTeamEarnings(sources.creators,sources.agencyCreators,sources.managers,settings,sources.automaticIncremental,sources.month);
 return result.nodes.find(node=>node.key==='owner:Team Dan / James')?.corePayoutCents||0;
}
