
export const getCostaEspanaLinen = (guests: number, nights: number): string[] => {
  const isLong = nights > 5;
  // Ensure we have a valid number for lookup. If guests is NaN/0/undefined, fallback to 1.
  const validGuests = (guests && !isNaN(guests)) ? guests : 1;
  const g = Math.min(Math.max(validGuests, 1), 4); 

  const rules: Record<number, { short: string[], long: string[] }> = {
    1: {
      short: [
        "1 toalha de banho", "1 toalha de rosto", "1 lençol casal elástico",
        "1 lençol casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "1 manta", "1 tapete de banheiro"
      ],
      long: [
        "2 toalhas de banho", "2 toalhas de rosto", "2 lençóis casal elástico",
        "2 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    },
    2: {
      short: [
        "2 toalhas de banho", "2 toalhas de rosto", "1 lençol casal elástico",
        "2 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "1 tapete de banheiro"
      ],
      long: [
        "4 toalhas de banho", "4 toalhas de rosto", "2 lençóis casal elástico",
        "4 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    },
    3: {
      short: [
        "3 toalhas de banho", "2 toalhas de rosto", "2 lençóis casal elástico",
        "3 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "1 tapete de banheiro"
      ],
      long: [
        "6 toalhas de banho", "4 toalhas de rosto", "4 lençóis casal elástico",
        "6 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "6 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    },
    4: {
      short: [
        "4 toalhas de banho", "2 toalhas de rosto", "2 lençóis casal elástico",
        "1 lençol solteiro elástico", "3 lençóis casal de cobrir",
        "1 lençol solteiro de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "1 tapete de banheiro"
      ],
      long: [
        "8 toalhas de banho", "4 toalhas de rosto", "4 lençóis casal elástico",
        "2 lençóis solteiro elástico", "6 lençóis casal de cobrir",
        "2 lençóis solteiro de cobrir", "1 edredom", "2 fronhas edredom",
        "8 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    }
  };

  const rule = rules[g];
  if (!rule) return [];

  return isLong ? rule.long : rule.short;
};
