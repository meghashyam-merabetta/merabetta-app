import React, {useState} from "react";
import {Platform,Text,View} from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import {request} from "../services/customer-api";
import {Button} from "./ui";
import {s} from "../theme";
import type {Order} from "../services/store";
export function ReportDownloads({order}:{order:Order}){
 const [busy,setBusy]=useState("");const [error,setError]=useState("");
 if(!order.reports?.length)return null;
 return <View style={{padding:16,gap:10}}><Text style={s.heading}>Reports</Text>{order.reports.map((report,index)=><Button key={report.id} loading={busy===report.id} disabled={!!busy} label={`Download ${report.label}${order.reports!.length>1?' '+(index+1):''}`} onPress={async()=>{
 if(busy)return;setBusy(report.id);setError("");
 try{
 const data=await request<{filename:string;base64:string}>(`/lab-bookings/${encodeURIComponent(order.id)}/reports/${report.id}`);
 if(Platform.OS==='web'){
 const bytes=Uint8Array.from(atob(data.base64),c=>c.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const link=document.createElement('a');link.href=url;link.download=data.filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }else{
 if(!FileSystem.cacheDirectory)throw Error('Report storage is unavailable.');
 const uri=FileSystem.cacheDirectory+data.filename;
 await FileSystem.writeAsStringAsync(uri,data.base64,{encoding:FileSystem.EncodingType.Base64});
 if(Platform.OS==='android'){
 const permission=await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
 if(permission.granted){const file=await FileSystem.StorageAccessFramework.createFileAsync(permission.directoryUri,data.filename,'application/pdf');await FileSystem.writeAsStringAsync(file,data.base64,{encoding:FileSystem.EncodingType.Base64});}
 else if(await Sharing.isAvailableAsync())await Sharing.shareAsync(uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf'});
 }else if(await Sharing.isAvailableAsync())await Sharing.shareAsync(uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf'});
 else throw Error('Saving reports is not available on this device.');
 await FileSystem.deleteAsync(uri,{idempotent:true});
 }
 }catch(e){setError(e instanceof Error?e.message:'Could not download report.');}finally{setBusy("");}
 }}/>) }{!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}</View>;
}
