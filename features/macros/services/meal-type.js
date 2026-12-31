/* Helper, not on class diagram · which meal a time of day belongs to. No screen shows it; it is kept with the entry (MealLogEntry.mealType) */
export function mealTypeAt(date) {
  const hour = date.getHours();
  return hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 18 ? 'snack' : 'dinner';
}
