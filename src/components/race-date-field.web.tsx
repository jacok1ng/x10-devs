import { Spacing } from "@/constants/theme"
import { useTheme } from "@/hooks/use-theme"

export type RaceDateFieldProps = {
  value: Date | null
  onValueChange: (date: Date) => void
}

const MIN_DAYS_AHEAD = 7

const inputStyle = {
  borderRadius: Spacing.one,
  paddingLeft: Spacing.three,
  paddingRight: Spacing.three,
  paddingTop: Spacing.two,
  paddingBottom: Spacing.two,
  fontSize: 16,
  border: "none",
  outline: "none",
  backgroundColor: "transparent",
  fontFamily: "inherit",
  width: "100%",
}

export function RaceDateField({ value, onValueChange }: RaceDateFieldProps) {
  const theme = useTheme()
  const minimumDate = new Date()
  minimumDate.setDate(minimumDate.getDate() + MIN_DAYS_AHEAD)

  return (
    <input
      type="date"
      value={value ? value.toISOString().slice(0, 10) : ""}
      min={minimumDate.toISOString().slice(0, 10)}
      onChange={(event) =>
        event.target.value && onValueChange(new Date(event.target.value))
      }
      style={{ ...inputStyle, color: theme.text }}
    />
  )
}
