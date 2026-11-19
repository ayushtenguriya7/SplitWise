export function equalSplit(totalPaise, participants, seed) {
    const count = participants.length;
    const base = Math.floor(totalPaise / count);
    const extra = totalPaise % count;
    const start = seed % count;
  
    return participants.map((person, index) => {
      const turn = (index - start + count) % count;
      return { userId: person.userId, sharePaise: turn < extra ? base + 1 : base };
    });
  }