# Selli

## UI work

- Before building or changing any screen, read `DESIGN_SYSTEM.md`.
- Take colors, type, spacing, radius and sizes from `src/theme.ts`. Do not hard-code hex values, font sizes or one-off spacing.
- Reuse the shared components in `src/components/` (Button, Chip, Segmented, EmptyState, ListingCard, SectionHeader, SearchField, Wordmark and the rest) before writing new ones. Extend a shared component with a prop rather than copying it.
- Import `Text` and `TextInput` from `src/components/Typography`, not from `react-native`.
- Check new screens in light mode, dark mode, large text, and Reduce Motion.
- When you add a token, shared component or pattern, update `DESIGN_SYSTEM.md`.
