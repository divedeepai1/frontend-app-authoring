import {
  buildExportClassDataBody,
  buildExportClassDataFilename,
  mapStudentsForClassDataExport,
} from './exportClassDataApi'

describe('exportClassDataApi helpers', () => {
  it('builds filename from class, school, and export date', () => {
    expect(
      buildExportClassDataFilename({
        className: 'Period 1 Algebra',
        schoolName: 'Lincoln High',
        exportDate: '2026-05-09',
      })
    ).toBe('Period_1_Algebra_Lincoln_High_2026-05-09.xlsx')
  })

  it('maps roster students for the Students sheet payload', () => {
    expect(
      mapStudentsForClassDataExport([
        {
          id: '123',
          username: 'jdoe',
          first_name: 'Jane',
          last_name: 'Doe',
          email: 'jane@school.edu',
        },
        { id: null },
      ])
    ).toEqual([
      {
        user_id: 123,
        username: 'jdoe',
        first_name: 'Jane',
        last_name: 'Doe',
        email: 'jane@school.edu',
      },
    ])
  })

  it('builds request body with course_ids and students', () => {
    expect(
      buildExportClassDataBody({
        courseIds: ['course-v1:ORG+COURSE1+RUN'],
        students: [{ id: 7, username: 'a', first_name: 'A', last_name: 'B', email: 'a@b.com' }],
      })
    ).toEqual({
      course_ids: ['course-v1:ORG+COURSE1+RUN'],
      students: [
        {
          user_id: 7,
          username: 'a',
          first_name: 'A',
          last_name: 'B',
          email: 'a@b.com',
        },
      ],
    })
  })
})
