import NativeDateTimePicker from "@expo/ui/community/datetime-picker"

export type RaceDateFieldProps = {
  value: Date | null
  onValueChange: (date: Date) => void
}

const MIN_DAYS_AHEAD = 7

export function RaceDateField({ value, onValueChange }: RaceDateFieldProps) {
  const minimumDate = new Date()
  minimumDate.setDate(minimumDate.getDate() + MIN_DAYS_AHEAD)

  return (
    <NativeDateTimePicker
      value={value ?? minimumDate}
      onValueChange={(event, selectedDate) =>
        selectedDate && onValueChange(selectedDate)
      }
      mode="date"
      minimumDate={minimumDate}
    />
  )
}
