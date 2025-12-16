// Generic Priority Queue (Min Heap)
export class MinHeap<T> {
  heap: T[];
  scoreFunction: (node: T) => number;

  constructor(scoreFunction: (node: T) => number) {
    this.heap = [];
    this.scoreFunction = scoreFunction;
  }

  push(node: T) {
    this.heap.push(node);
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): T | undefined {
    if (this.heap.length === 0) return undefined;
    const root = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0 && last) {
      this.heap[0] = last;
      this.bubbleDown(0);
    }
    return root;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  bubbleUp(index: number) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.scoreFunction(this.heap[index]) < this.scoreFunction(this.heap[parentIndex])) {
        [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
        index = parentIndex;
      } else {
        break;
      }
    }
  }

  bubbleDown(index: number) {
    while (true) {
      let smallest = index;
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;

      if (leftChild < this.heap.length && this.scoreFunction(this.heap[leftChild]) < this.scoreFunction(this.heap[smallest])) {
        smallest = leftChild;
      }
      if (rightChild < this.heap.length && this.scoreFunction(this.heap[rightChild]) < this.scoreFunction(this.heap[smallest])) {
        smallest = rightChild;
      }

      if (smallest !== index) {
        [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
        index = smallest;
      } else {
        break;
      }
    }
  }
}

// Generic Queue for O(1) operations
export class Queue<T> {
  private items: Record<number, T> = {};
  private head = 0;
  private tail = 0;

  enqueue(item: T) {
    this.items[this.tail] = item;
    this.tail++;
  }

  dequeue(): T | undefined {
    if (this.head === this.tail) return undefined;
    const item = this.items[this.head];
    delete this.items[this.head];
    this.head++;
    return item;
  }

  isEmpty(): boolean {
    return this.head === this.tail;
  }
}