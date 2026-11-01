import { ResponsiveText as Text } from './ResponsiveText';
import React, { useState } from "react";
import { ActivityIndicator, View } from 'react-native';
import { Card, Row, Button } from "./ui";
import { useMasterData, type Faq } from "../services/master-api";
import { colors, s } from "../theme";

export function FaqList() {
  const { data, loading, error, retry } = useMasterData<Faq>("/faqs");
  const [expanded, setExpanded] = useState<string[]>([]);
  return (
    <Card>
      {loading && <ActivityIndicator color={colors.purple} />}
      {!!error && <>
        <Text style={s.muted}>{error}</Text>
        <Button label="Retry" onPress={retry} />
      </>}
      {!loading && !error && data.length === 0 && <Text style={s.muted}>No FAQs available yet.</Text>}
      {data.map(faq => (
        <View key={faq.id}>
          <Row
            title={faq.question}
            icon={expanded.includes(faq.id) ? "chevron-up" : "chevron-down"}
            onPress={() => setExpanded(previous => previous.includes(faq.id)
              ? previous.filter(id => id !== faq.id) : [...previous, faq.id])}
          />
          {expanded.includes(faq.id) && <Text style={[s.muted, { paddingVertical: 12 }]}>{faq.answer}</Text>}
        </View>
      ))}
    </Card>
  );
}
