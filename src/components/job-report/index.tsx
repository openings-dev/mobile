import { Clock3, FileText, Flag, Link } from "lucide-react-native";
import { useState } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { Sheet } from "@/components/sheet";
import { useAppTheme } from "@/contexts/theme";
import { openHttpsUrl } from "@/services/external-actions";
import { useLocale } from "@/contexts/locale";

interface JobReportProps {
  canonicalUrl: string;
  onClose: () => void;
  sourceUrl: string;
  jobId: string;
}
const SUPPORT_EMAIL = "support@openings.dev";

export function JobReport({ canonicalUrl, onClose, sourceUrl, jobId }: JobReportProps): React.ReactNode {
  const { messages } = useLocale();
  const copy = messages.safety;
  const { theme } = useAppTheme();
  const [reason, setReason] = useState("");
  const { discovery } = messages;
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const openDraft = async () => {
    setPending(true);
    setFailed(false);
    const subject = copy.emailSubject.replace("{id}", jobId);
    const body = `${reason}\n${copy.emailBody}\n\n\n${copy.listingReference}: ${canonicalUrl}\n${copy.originalReference}: ${sourceUrl}`;
    try {
      await Linking.openURL(
        `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      );
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };
  return (
    <Sheet
      title={reason ? discovery.review : copy.reportTitle}
      closeLabel={messages.common.close}
      onClose={onClose}
      visible
    >
      {!reason ? (
        <>
          <Text className="font-body text-product-body text-muted-foreground">{discovery.reportReason}</Text>
          <View>
            {[
              { icon: Clock3, label: discovery.closed },
              { icon: FileText, label: discovery.incorrect },
              { icon: Link, label: discovery.broken },
              { icon: Flag, label: copy.reportTitle },
            ].map(({ icon: Icon, label }) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                className="min-h-[56px] flex-row items-center gap-3 border-t border-line py-2"
                onPress={() => setReason(label)}
              >
                <Icon size={19} strokeWidth={1.8} color={theme.colors["primary-deep"]} />
                <Text className="flex-1 font-body text-base font-semibold text-foreground">{label}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <>
          <Text className="font-body text-base font-semibold text-foreground">{reason}</Text>
          <Text className="font-body text-product-body text-muted-foreground">
            {messages.jobs.dataConfidence.originalAuthority}
          </Text>
          <Pressable
            accessibilityRole="link"
            className="min-h-11 items-center justify-center rounded-control border border-control px-3 py-2"
            onPress={() => void openHttpsUrl(sourceUrl).catch(() => Alert.alert(discovery.openError))}
          >
            <Text className="font-body text-product-body font-semibold text-primary-deep">
              {messages.jobs.openOriginal}
            </Text>
          </Pressable>
          <Text className="font-body text-product-body text-foreground">{copy.reportHelp}</Text>
          {failed ? (
            <Text accessibilityRole="alert" className="font-body text-product-body text-foreground">
              {copy.emailError}
            </Text>
          ) : null}
          <Text selectable className="font-body text-product-body text-foreground">
            {SUPPORT_EMAIL}
          </Text>
          <View className="gap-2">
            <Text className="font-body text-label font-semibold text-foreground">
              {copy.listingReference}
            </Text>
            <Text selectable className="font-body text-product-body text-foreground">
              {canonicalUrl}
            </Text>
            <Text className="font-body text-label font-semibold text-foreground">
              {copy.originalReference}
            </Text>
            <Text selectable className="font-body text-product-body text-foreground">
              {sourceUrl}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            className="min-h-11 items-center justify-center rounded-control bg-primary px-16 py-3 disabled:opacity-50"
            disabled={pending}
            onPress={() => void openDraft()}
          >
            <Text className="font-body text-label font-semibold text-primary-foreground">
              {copy.openEmail}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            className="min-h-11 items-center justify-center rounded-control border border-line px-16 py-3"
            onPress={onClose}
          >
            <Text className="font-body text-label text-foreground">{messages.common.close}</Text>
          </Pressable>
        </>
      )}
    </Sheet>
  );
}
