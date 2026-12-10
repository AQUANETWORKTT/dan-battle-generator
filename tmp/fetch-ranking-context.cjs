require('@next/env').loadEnvConfig(process.cwd(),true,{info(){},error(){}});
const db=require('@supabase/supabase-js').createClient(process.env.NEXT_PUBLIC_SUBMISSIONS_SUPABASE_URL,process.env.SUBMISSIONS_SUPABASE_SERVICE_ROLE_KEY),fs=require('fs');
(async()=>{
 const s=await db.from('poster_templates').select('template_json').eq('name','manager-assignment-settings').single();if(s.error)throw s.error;
 const l=await db.from('creator_daily_stats').select('stat_date').or('data_period.is.null,data_period.neq.mature_month_total').order('stat_date',{ascending:false}).limit(1).single();if(l.error)throw l.error;
 const rows=[];for(let from=0;;from+=1000){const r=await db.from('creator_daily_stats').select('creator_id,creator_username,manager_email,email,group_name,team,status').eq('stat_date',l.data.stat_date).or('data_period.is.null,data_period.neq.mature_month_total').order('id').range(from,from+999);if(r.error)throw r.error;rows.push(...r.data);if(r.data.length<1000)break;}
 const m=await db.from('poster_templates').select('template_json').like('name','manual-manager-change-v1:%');if(m.error)throw m.error;
 fs.writeFileSync('C:/Users/james/AppData/Local/Temp/ranking-context.json',JSON.stringify({assignments:s.data.template_json.assignments,date:l.data.stat_date,rows,manual:m.data.map(r=>r.template_json)}));console.log(JSON.stringify({date:l.data.stat_date,roster:rows.length,assignmentNames:Object.keys(s.data.template_json.assignments.managerNames||{}).length}));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
