import { describe, expect, it } from "vitest";
import { parseNumeric, numericAnswerMatches } from "./answers";

describe("parseNumeric", () => {
  it("parses decimals", () => {
    expect(parseNumeric("0.5")).toBe(0.5);
    expect(parseNumeric(".5")).toBe(0.5);
    expect(parseNumeric("-3.25")).toBe(-3.25);
  });
  it("parses fractions", () => {
    expect(parseNumeric("1/2")).toBe(0.5);
    expect(parseNumeric("-3/4")).toBe(-0.75);
  });
  it("parses mixed numbers", () => {
    expect(parseNumeric("1 1/2")).toBe(1.5);
    expect(parseNumeric("-1 1/4")).toBe(-1.25);
  });
  it("rejects garbage and div by zero", () => {
    expect(parseNumeric("abc")).toBeNull();
    expect(parseNumeric("1/0")).toBeNull();
    expect(parseNumeric("")).toBeNull();
  });
});

describe("numericAnswerMatches", () => {
  it("accepts equivalent forms", () => {
    expect(numericAnswerMatches(".5", ["1/2"])).toBe(true);
    expect(numericAnswerMatches("0.50", ["1/2"])).toBe(true);
    expect(numericAnswerMatches("1 1/2", ["3/2"])).toBe(true);
    expect(numericAnswerMatches("1.5", ["3/2", "7/4"])).toBe(true);
  });
  it("rejects wrong answers", () => {
    expect(numericAnswerMatches("0.51", ["1/2"])).toBe(false);
    expect(numericAnswerMatches("2", ["1/2"])).toBe(false);
    expect(numericAnswerMatches("x", ["1/2"])).toBe(false);
  });
});
