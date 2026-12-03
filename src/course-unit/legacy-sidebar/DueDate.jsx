import React, { useState } from 'react';
import { Form, Stack, Button } from '@openedx/paragon';
import classNames from 'classnames';
import { base_url } from '../../compugrade-constants';
import {
  civilDateToGmtMidnightIso,
  getLocalCivilDateString,
  toCivilDateOnly,
} from '../../cms-edx-frontend/utils/dates';

const DueDate = ({ date, blockId }) => {
  const [dueDate, setDueDate] = useState(toCivilDateOnly(date) || '');

  // Viewer-local today for the date input min (not UTC via toISOString).
  const today = getLocalCivilDateString();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Persist civil date as GMT midnight of that Y-M-D (no fixed +4h / T13:00 hacks).
    const isoDateTime = civilDateToGmtMidnightIso(dueDate);
    if (!isoDateTime) {
      return;
    }

    try {
      const response = await fetch(`${base_url}/api/openedx/update_rubric`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          due_date: isoDateTime,
          openedx_based_id: blockId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update rubric: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error during saving:', error);
    }
  };

  return (
    <Stack className="course-unit-sidebar-header" direction="vertical">
      <h3 className="course-unit-sidebar-header-title m-0">Due Date</h3>
      <Form className="mt-3 w-100">
        <Form.Group className={classNames('form-group-custom')}>
          <Form.Control
            type="date"
            value={dueDate}
            min={today}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-100 me-2"
            style={{ backgroundColor: 'white' }}
          />
          <Button
            variant="outline-primary bg-primary text-white"
            onClick={handleSubmit}
            aria-label="Save Due Date"
            className="mt-3"
          >
            Save Due Date
          </Button>
        </Form.Group>
      </Form>
    </Stack>
  );
};

export default DueDate;
