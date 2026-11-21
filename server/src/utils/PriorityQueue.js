export class PriorityQueue {
    constructor(comesFirst) {
      this.items = [];
      this.comesFirst = comesFirst;
    }
  
    get size() {
      return this.items.length;
    }
  
    push(item) {
      this.items.push(item);
      this.moveUp(this.items.length - 1);
    }
  
    pop() {
      const top = this.items[0];
      const last = this.items.pop();
      if (this.items.length > 0) {
        this.items[0] = last;
        this.moveDown(0);
      }
      return top;
    }
  
    moveUp(index) {
      while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        if (!this.comesFirst(this.items[index], this.items[parent])) break;
        this.swap(index, parent);
        index = parent;
      }
    }
  
    moveDown(index) {
      const length = this.items.length;
      while (true) {
        const left = 2 * index + 1;
        const right = left + 1;
        let best = index;
  
        if (left < length && this.comesFirst(this.items[left], this.items[best])) best = left;
        if (right < length && this.comesFirst(this.items[right], this.items[best])) best = right;
        if (best === index) break;
  
        this.swap(index, best);
        index = best;
      }
    }
  
    swap(i, j) {
      [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
    }
  }