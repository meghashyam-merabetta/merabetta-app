import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, View } from 'react-native';
import dummyAreas from "../data/lab-service-areas.json";
import { Button, Card } from "./ui";
import { colors, s } from "../theme";
export type LabArea = { id: string; name: string; city: string; state: string; postalCode: string; serviceable: boolean };
export function LabAreaPicker({ labId, onSelect, onClose }: { labId: string; onSelect: (area: LabArea) => void; onClose: () => void }) {
 const [query,setQuery]=useState("");
 const [error,setError]=useState("");
 const areas = useMemo<LabArea[]>(() => {
   const search = query.trim().toLowerCase();
   return dummyAreas
     .filter(area => !search || [area.name, area.city, area.state, area.postalCode].some(value => value.toLowerCase().includes(search)))
     .map(({ labIds, ...area }) => ({ ...area, serviceable: labIds.includes(labId) }));
 }, [query, labId]);
 return <Modal visible transparent animationType="fade" onRequestClose={onClose}><View style={s.modal}><View style={{width:"100%",maxWidth:480,maxHeight:"85%"}}><Card>
 <Text style={s.title}>Select locality/village/area</Text><Text style={s.muted}>Choose your sample collection area.</Text><Text style={s.tiny}>Demo areas: Baner, Wakad, Hinjawadi, Kothrud, Hadapsar, Aundh, Wagholi, Pirangut, Mulshi, Shivapur.</Text>
 <TextInput autoFocus accessibilityLabel="Search locality, village or area" placeholder="Type area name or PIN code" placeholderTextColor={colors.muted} style={s.field} value={query} onChangeText={text => { setQuery(text); setError(""); }}/>
 {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
 {!error && !areas.length && <Text style={s.error}>Not serviceable. No matching area found.</Text>}
 <ScrollView keyboardShouldPersistTaps="handled" style={{maxHeight:260}}>{areas.map(area=><Pressable accessibilityRole="button" key={area.id} style={{paddingVertical:14,borderBottomWidth:1,borderColor:colors.line}} onPress={()=>{if(area.serviceable)onSelect(area);else setError("Not serviceable. Please select another locality/village/area.");}}><Text style={s.heading}>{area.name}</Text><Text style={s.tiny}>{area.city}, {area.state} - {area.postalCode}</Text><Text style={[s.tiny,{color:area.serviceable?colors.accent:colors.muted}]}>{area.serviceable?"Serviceable":"Not serviceable"}</Text></Pressable>)}</ScrollView>
 <Button secondary label="Cancel" onPress={onClose}/></Card></View></View></Modal>;
}
