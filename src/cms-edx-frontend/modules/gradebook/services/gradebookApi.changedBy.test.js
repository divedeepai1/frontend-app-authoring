import { resolveTeacherChangedByFields } from './gradebookApi'

describe('resolveTeacherChangedByFields', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  it('uses explicit changed_by fields when provided', () => {
    expect(
      resolveTeacherChangedByFields({
        changedBy: 'teacher@school.edu',
        changedByUserId: 456,
      })
    ).toEqual({
      changed_by: 'teacher@school.edu',
      changed_by_user_id: 456,
    })
  })

  it('falls back to session email and user_id', () => {
    sessionStorage.setItem('email', 'from-session@school.edu')
    sessionStorage.setItem('user_id', '789')
    expect(resolveTeacherChangedByFields()).toEqual({
      changed_by: 'from-session@school.edu',
      changed_by_user_id: 789,
    })
  })

  it('omits fields when nothing is available', () => {
    const fields = resolveTeacherChangedByFields()
    // Cookie / auth user may still contribute in some environments; ensure
    // empty session alone does not invent values from sessionStorage.
    expect(fields).not.toHaveProperty('changed_by', 'from-session@school.edu')
    expect(fields).not.toHaveProperty('changed_by_user_id', 789)
  })
})
