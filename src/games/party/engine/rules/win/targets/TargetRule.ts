import { WinRule } from "../WinRule";

export abstract class TargetRule extends WinRule {
  protected readonly target: number;
  protected abstract readonly unit: string;

  constructor(target: number) {
    super();
    this.target = target;
  }

  get summary() {
    return `${this.target} ${this.unit}`;
  }
}
