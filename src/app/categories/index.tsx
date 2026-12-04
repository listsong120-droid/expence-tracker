import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { Icon } from '../../components/ui/Icon';
import { Input } from '../../components/ui/Input';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { Sheet } from '../../components/ui/Sheet';
import { ColorPicker, IconPicker } from '../../components/forms/ColorIconPicker';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { Category, CategoryType } from '../../types';
import {
  categoryUsage,
  createCategory,
  deleteCategory,
  replaceAndDeleteCategory,
  updateCategory,
} from '../../database/repositories/categories';
import { haptics } from '../../services/haptics';

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const categories = useAppStore((state) => state.categories);
  const reload = useAppStore((state) => state.reload);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>('expense');
  const [color, setColor] = useState('#B8F36B');
  const [icon, setIcon] = useState('shapes');
  const [error, setError] = useState<string | null>(null);

  const openCreate = (categoryType: CategoryType) => {
    setEditing(null);
    setName('');
    setType(categoryType);
    setColor(categoryType === 'expense' ? '#FF8A65' : '#55D6A7');
    setIcon('shapes');
    setError(null);
    setSheetOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    setType(category.type);
    setColor(category.color);
    setIcon(category.icon);
    setError(null);
    setSheetOpen(true);
  };

  const save = async () => {
    if (!name.trim()) {
      setError('Give the category a name.');
      return;
    }
    try {
      if (editing) await updateCategory(editing.id, { name, type, color, icon });
      else await createCategory({ name, type, color, icon });
      await reload();
      haptics.success();
      setSheetOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The category could not be saved.');
    }
  };

  const remove = async (category: Category) => {
    const usage = await categoryUsage(category.id);
    if (usage.transactions === 0 && usage.budgets === 0) {
      Alert.alert('Delete category?', 'Nothing is using it.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteCategory(category.id);
            await reload();
            haptics.warning();
            setSheetOpen(false);
          },
        },
      ]);
      return;
    }

    const fallbackId = category.type === 'expense' ? 'cat_other' : 'cat_other_income';
    const fallback = categories.find((item) => item.id === fallbackId && item.id !== category.id);

    Alert.alert(
      'Category is in use',
      `${usage.transactions} transaction(s) and ${usage.budgets} budget(s) use this category. Move them to ${
        fallback?.name ?? 'another category'
      } and delete it?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: fallback ? `Move to ${fallback.name}` : 'Unavailable',
          style: 'destructive',
          onPress: async () => {
            if (!fallback) return;
            await replaceAndDeleteCategory(category.id, fallback.id);
            await reload();
            haptics.success();
            setSheetOpen(false);
          },
        },
      ],
    );
  };

  const sections: { title: string; type: CategoryType }[] = [
    { title: 'Expense categories', type: 'expense' },
    { title: 'Income categories', type: 'income' },
  ];

  return (
    <Screen scroll>
      <ScreenHeader title="Categories" subtitle="Tap a category to rename, restyle or delete it" />

      {sections.map((section) => {
        const items = categories.filter((category) => category.type === section.type);
        return (
          <View key={section.type} style={{ marginBottom: spacing.lg }}>
            <View style={styles.sectionHeader}>
              <AppText variant="caption" muted uppercase>
                {section.title}
              </AppText>
              <Pressable onPress={() => openCreate(section.type)} hitSlop={8}>
                <AppText variant="caption" weight="semibold" color={colors.accent}>
                  + Add
                </AppText>
              </Pressable>
            </View>

            <Card padding={0} style={{ paddingHorizontal: spacing.md }}>
              {items.map((category, index) => (
                <Pressable
                  key={category.id}
                  onPress={() => openEdit(category)}
                  style={[
                    styles.row,
                    index < items.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.borderSoft,
                    },
                  ]}
                >
                  <View style={[styles.iconWrap, { backgroundColor: `${category.color}22` }]}>
                    <Icon name={category.icon} size={16} color={category.color} />
                  </View>
                  <AppText variant="body" style={{ flex: 1, marginLeft: spacing.sm }} numberOfLines={1}>
                    {category.name}
                  </AppText>
                  {category.isDefault ? (
                    <AppText variant="micro" muted uppercase>
                      Default
                    </AppText>
                  ) : null}
                  <View style={{ marginLeft: spacing.xs }}>
                    <Icon name="chevron-right" size={15} color={colors.textFaint} />
                  </View>
                </Pressable>
              ))}
            </Card>
          </View>
        );
      })}

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit category' : 'New category'}
        subtitle="Icons and colours keep your reports readable."
        footer={
          <View style={{ gap: spacing.xs }}>
            <Button label={editing ? 'Save category' : 'Create category'} onPress={save} fullWidth />
            {editing ? (
              <Button label="Delete category" variant="ghost" onPress={() => remove(editing)} fullWidth />
            ) : null}
          </View>
        }
      >
        <Input label="Name" value={name} onChangeText={setName} placeholder="e.g. Pet care" />

        <View style={styles.chipRow}>
          {(['expense', 'income'] as CategoryType[]).map((option) => (
            <Chip
              key={option}
              label={option === 'expense' ? 'Expense' : 'Income'}
              selected={type === option}
              onPress={() => setType(option)}
            />
          ))}
        </View>

        <ColorPicker value={color} onChange={setColor} />
        <IconPicker value={icon} onChange={setIcon} />

        {error ? (
          <AppText variant="caption" color={colors.expense} style={{ marginTop: spacing.sm }}>
            {error}
          </AppText>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
});
