
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { Icon } from '../../components/ui/Icon';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import {
  IMPORT_FIELDS,
  autoMapColumns,
  buildImportPreview,
  commitImport,
  exportTransactionsCsv,
  pickCsvFile,
  type ImportColumnMap,
  type PickedCsv,
} from '../../services/backup';
import type { ImportPreviewRow } from '../../types';
import { formatCurrency } from '../../utils/currency';

export default function DataScreen() {
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);

  const [picked, setPicked] = useState<PickedCsv | null>(null);
  const [mapping, setMapping] = useState<ImportColumnMap | null>(null);
  const [preview, setPreview] = useState<ImportPreviewRow[] | null>(null);
  const [busy, setBusy] = useState(false);

  const onExport = async () => {
    setBusy(true);
    try {
      const result = await exportTransactionsCsv();
      Alert.alert(
        'Export ready',
        result.shared
          ? `${result.count} transactions were written to a CSV file and handed to the share sheet.`
          : `${result.count} transactions were written to:\n${result.uri}`,
      );
    } catch (error) {
      Alert.alert('Export failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  };

  const onPick = async () => {
    setBusy(true);
    try {
      const file = await pickCsvFile();
      if (!file) return;
      setPicked(file);
      const auto = autoMapColumns(file.headers);
      setMapping(auto);
      setPreview(await buildImportPreview(file, auto, preferences.currency));
    } catch (error) {
      Alert.alert('Could not read file', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  };

  const refreshPreview = async (nextMapping: ImportColumnMap) => {
    if (!picked) return;
    setMapping(nextMapping);
    setPreview(await buildImportPreview(picked, nextMapping, preferences.currency));
  };

  const onImport = async () => {
    if (!preview) return;
    const valid = preview.filter((row) => !row.error && !row.duplicate).length;
    if (valid === 0) {
      Alert.alert('Nothing to import', 'Every row is either a duplicate or has an error.');
      return;
    }
    Alert.alert('Import transactions?', `${valid} valid row(s) will be added to your ledger.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Import',
        onPress: async () => {
          setBusy(true);
          try {
            const result = await commitImport(preview, preferences.currency);
            await reload();
            setPicked(null);
            setPreview(null);
            setMapping(null);
            Alert.alert(
              'Import complete',
              `${result.imported} imported · ${result.skipped} skipped${
                result.errors.length ? `\n\n${result.errors.slice(0, 4).join('\n')}` : ''
              }`,
            );
          } catch (error) {
            Alert.alert('Import failed', error instanceof Error ? error.message : 'Unknown error');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const resetImport = () => {
    setPicked(null);
    setPreview(null);
    setMapping(null);
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Export & import" subtitle="CSV keeps your ledger portable" />

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
            <Icon name="download" size={16} color={colors.accent} />
          </View>
          <AppText variant="title" style={{ marginLeft: spacing.sm }}>
            Export CSV
          </AppText>
        </View>
        <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
          Columns: Transaction ID, Date, Type, Amount, Currency, Category, Account, Description,
          Notes. Files are written to the app cache and shared only when you choose.
        </AppText>
        <Button label="Export transactions" onPress={onExport} loading={busy} fullWidth style={{ marginTop: spacing.md }} />
      </Card>

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.secondarySoft }]}>
            <Icon name="upload" size={16} color={colors.secondary} />
          </View>
          <AppText variant="title" style={{ marginLeft: spacing.sm }}>
            Import CSV
          </AppText>
        </View>

        {!picked ? (
          <>
            <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
              Pick a CSV file, confirm how columns map to Spendly fields, then review the preview
              before anything is written. Duplicate rows are detected automatically.
            </AppText>
            <Button
              label="Choose CSV file"
              variant="secondary"
              onPress={onPick}
              loading={busy}
              fullWidth
              style={{ marginTop: spacing.md }}
            />
          </>
        ) : null}

        {picked && mapping ? (
          <View style={{ marginTop: spacing.md }}>
            <View style={styles.fileRow}>
              <Icon name="file" size={14} color={colors.textMuted} />
              <AppText variant="caption" muted style={{ flex: 1, marginLeft: 6 }} numberOfLines={1}>
                {picked.name} · {picked.rows.length} rows
              </AppText>
              <AppText variant="caption" weight="semibold" color={colors.accent} onPress={resetImport}>
                Change
              </AppText>
            </View>

            <AppText variant="caption" muted uppercase style={{ marginTop: spacing.md }}>
              Column mapping
            </AppText>

            {IMPORT_FIELDS.map((field) => (
              <View key={field.key} style={{ marginTop: spacing.xs }}>
                <AppText variant="caption" weight="medium">
                  {field.label}
                  {field.required ? ' *' : ''}
                </AppText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: spacing.xxs, paddingVertical: 4 }}
                >
                  <Chip
                    label="Skip"
                    size="sm"
                    selected={!mapping[field.key]}
                    onPress={() => refreshPreview({ ...mapping, [field.key]: '' })}
                  />
                  {picked.headers.map((header) => (
                    <Chip
                      key={`${field.key}-${header}`}
                      label={header}
                      size="sm"
                      selected={mapping[field.key] === header}
                      onPress={() => refreshPreview({ ...mapping, [field.key]: header })}
                    />
                  ))}
                </ScrollView>
              </View>
            ))}

            {preview ? (
              <View style={{ marginTop: spacing.md }}>
                <AppText variant="caption" muted uppercase>
                  Preview
                </AppText>
                <AppText variant="caption" muted style={{ marginBottom: spacing.xs }}>
                  {preview.filter((row) => !row.error && !row.duplicate).length} will import ·{' '}
                  {preview.filter((row) => row.duplicate).length} duplicates ·{' '}
                  {preview.filter((row) => row.error).length} errors
                </AppText>

                {preview.slice(0, 12).map((row) => (
                  <View
                    key={`${row.line}-${row.date}-${row.amount}`}
                    style={[styles.previewRow, { borderBottomColor: colors.borderSoft }]}
                  >
                    <View style={{ flex: 1 }}>
                      <AppText variant="caption" numberOfLines={1}>
                        {row.description || row.category || 'Row'} · {row.date}
                      </AppText>
                      <AppText
                        variant="micro"
                        color={row.error ? colors.expense : row.duplicate ? colors.warning : colors.textMuted}
                      >
                        Line {row.line} · {row.error ?? (row.duplicate ? 'Duplicate' : row.type ?? 'unknown')}
                      </AppText>
                    </View>
                    <AppText variant="caption" weight="semibold" tabular>
                      {row.amount ? formatCurrency(row.amount, row.currency) : '—'}
                    </AppText>
                  </View>
                ))}

                <Button
                  label="Import valid rows"
                  onPress={onImport}
                  loading={busy}
                  fullWidth
                  style={{ marginTop: spacing.md }}
                />
              </View>
            ) : null}
          </View>
        ) : null}
      </Card>

      <Card padding={spacing.md}>
        <AppText variant="caption" muted>
          Files are validated before import: unreadable dates, unknown types and non-positive
          amounts are rejected per row, and every error is reported after the import finishes.
        </AppText>
      </Card>

      <View style={{ height: spacing.xl }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
});
