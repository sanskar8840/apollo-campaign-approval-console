import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
const fixture = name => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`,import.meta.url)));
export const icp=fixture('icp');
const contacts=fixture('contacts');
export function reason(c){return c.optedOut?'Opted out':c.industry!==icp.industry||c.country!==icp.country||!icp.roles.includes(c.role)||c.employees<icp.minEmployees||c.employees>icp.maxEmployees?'ICP mismatch':null;}
export const apollo={searchPeople:()=>contacts.map(c=>({...c,reason:reason(c)}))};
function fail(status,message){throw Object.assign(new Error(message),{status});}
// Local implementation of POST /v1/campaigns. No network transport exists.
export const vomyra={createCampaign(body){if(body.start!==false||body.phone_number!=='DEMO_SENDER'||!body.leads?.length||body.leads.some(l=>!/^DEMO_\d+$/.test(l.mobile)))fail(400,'Only pending fictional campaigns are supported');return {success:true,data:{campaign:{id:'CMP-'+randomUUID().slice(0,8),status:'pending',started:false,phone_number:body.phone_number,leads_submitted:body.leads.length,created_at:new Date().toISOString()}}};}};
// Local implementation of Sheets values.append, using the documented ValueRange shape.
export const sheets={append(state,spreadsheetId,range,options,body){if(spreadsheetId!=='demo-sheet'||range!=='Campaigns!A:E'||options.valueInputOption!=='RAW'||!Array.isArray(body.values))fail(400,'Invalid local sheet append');const first=state.rows.length+2;state.rows.push(...body.values);return {spreadsheetId,tableRange:`Campaigns!A1:E${first-1}`,updates:{updatedRange:`Campaigns!A${first}:E${first+body.values.length-1}`,updatedRows:body.values.length}};}};
export function createService(file){
 const load=()=>{try{return JSON.parse(readFileSync(file,'utf8'));}catch(e){if(e.code==='ENOENT')return {campaigns:[],rows:[]};throw e;}};
 const save=s=>{mkdirSync(dirname(file),{recursive:true});writeFileSync(file+'.tmp',JSON.stringify(s,null,2));renameSync(file+'.tmp',file);};
 const validate=ids=>{if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)fail(400,'Select unique eligible contacts');return ids.map(id=>{const c=contacts.find(x=>x.id===id);if(!c)fail(400,'Unknown contact');if(reason(c))fail(403,`${c.name}: ${reason(c)}`);return c;});};
 return {overview(){return {icp,contacts:apollo.searchPeople(),...load()};},create(ids){const selected=validate(ids);const s=load();if(s.campaigns.some(c=>c.status==='pending'))fail(409,'Complete the pending local approval first');const request={phone_number:'DEMO_SENDER',leads:selected.map(c=>({mobile:c.mobile,name:c.name})),start:false};const response=vomyra.createCampaign(request);const campaign={...response.data.campaign,contactIds:ids,names:selected.map(c=>c.name),localApproval:false,request};s.campaigns.push(campaign);campaign.sheetReceipt=sheets.append(s,'demo-sheet','Campaigns!A:E',{valueInputOption:'RAW'},{majorDimension:'ROWS',values:[[campaign.id,campaign.names.join(', '),'pending',campaign.created_at,'No']]});save(s);return campaign;},approve(id){const s=load();const c=s.campaigns.find(c=>c.id===id);if(!c)fail(404,'Campaign not found');if(c.localApproval)return c;validate(c.contactIds);c.localApproval=true;c.status='approved_locally';c.approvedAt=new Date().toISOString();const row=s.rows.find(r=>r[0]===id);if(!row)fail(500,'Missing sheet record');row[2]=c.status;row[4]='Yes';save(s);return c;}};
}
