export const TEMPLATE1 = 1
export const TEMPLATE2 = 2
export const TEMPLATE3 = 3
export const TEMPLATE4 = 4
export const TEMPLATE5 = 5
export const TEMPLATE6 = 6
export const TEMPLATE7 = 7
export const TEMPLATE8 = 8
export const TEMPLATE9 = 9
export const TEMPLATE10 = 10
export const TEMPLATE11 = 11
export const TEMPLATE12 = 12
export const TEMPLATE13 = 13
export const TEMPLATE14 = 14

export const TEMPLATES = [
  TEMPLATE1,
  TEMPLATE2,
  TEMPLATE3,
  TEMPLATE4,
  TEMPLATE5,
  TEMPLATE6,
  TEMPLATE7,
  TEMPLATE8,
  TEMPLATE9,
  TEMPLATE10,
  TEMPLATE11,
  TEMPLATE12,
  TEMPLATE13,
  TEMPLATE14
] as const

export type TemplateId = (typeof TEMPLATES)[number]

export const NEWLINE = '\\\\'
export const WHITESPACE = '\\ '
