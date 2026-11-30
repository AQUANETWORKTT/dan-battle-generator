export type ManualManagerChange={creatorId:string;username:string;managerKey:string;managerEmail:string;managerName:string;group:string;updatedAt:string;history?:{at:string;managerEmail:string;managerName:string;action:'transfer'|'remove'}[]};
export type ManualManagerChanges=Record<string,ManualManagerChange>;
// A transfer follows the permanent ID through renames and later uploads.
// Never mutate uploaded records: earnings can continue using their raw manager.
export function applyManualManagerChanges<T extends Record<string,unknown>>(rows:T[],changes:ManualManagerChanges):T[]{
 return rows.map(row=>{const change=changes[String(row.creator_id||'')];return change?{...row,manager_email:change.managerEmail,email:change.managerEmail,creator_network_manager:change.managerEmail,team:change.managerName,group_name:change.group,manual_manager_change:true}:row;});
}
