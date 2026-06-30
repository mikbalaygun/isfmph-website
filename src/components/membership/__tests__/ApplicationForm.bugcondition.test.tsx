import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApplicationForm from '../ApplicationForm';

const mockTypes = [
  {
    name: 'Full Member',
    slug: 'full' as const,
    fee: 100,
    currency: 'EUR' as const,
    benefits: ['Access to publications'],
  },
];

const BASE_SETTINGS = {
  bankName: 'ING Belgium',
  accountHolder: 'ISFMPh',
  iban: 'BE68 3631 5765 7018',
  bic: 'BBRUBEBB',
  paymentInstructions: 'Please include the applicant full name in the transfer reference.',
  provisionalMessage:
    'Thank you for applying. Our board reviews applications every 3 months and will send payment details separately.',
};

describe('ApplicationForm final step', () => {
  let fetchCalls: Array<{ url: string; init?: RequestInit }>;

  function stubFetch(showBankDetails: boolean) {
    fetchCalls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, init?: RequestInit) => {
        fetchCalls.push({ url: url.toString(), init });

        if (url.toString().includes('/api/membership-payment-settings')) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: { ...BASE_SETTINGS, showBankDetails },
              }),
          });
        }

        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, data: { id: 'app-1' } }),
        });
      }),
    );
  }

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  async function waitForSettings() {
    await waitFor(() =>
      expect(
        fetchCalls.some((call) => call.url.includes('/api/membership-payment-settings')),
      ).toBe(true),
    );
  }

  async function fillStepPersonal(user: ReturnType<typeof userEvent.setup>) {
    await user.selectOptions(screen.getByLabelText(/title/i), 'Dr');
    await user.type(screen.getByLabelText(/last name/i), 'Doe');
    await user.type(screen.getByLabelText(/first name/i), 'Jane');
    await user.selectOptions(screen.getByLabelText(/document type/i), 'PASSPORT');
    await user.type(screen.getByLabelText(/document number/i), 'P1234567');
    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.selectOptions(screen.getByLabelText(/membership type/i), 'full');
    await user.click(screen.getByRole('button', { name: /next step/i }));
  }

  async function fillStepAddress(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText(/full address/i), 'Example Street 1');
    await user.type(screen.getByLabelText(/city/i), 'Brussels');
    await user.type(screen.getByLabelText(/zip code/i), '1000');
    await user.type(screen.getByLabelText(/country/i), 'Belgium');
    await user.type(screen.getByLabelText(/telephone number/i), '+32555123456');
    await user.click(screen.getByRole('button', { name: /next step/i }));
  }

  async function fillStepDetails(
    user: ReturnType<typeof userEvent.setup>,
    file?: File,
  ) {
    await user.type(screen.getByLabelText(/declared profession or job/i), 'Physician');
    if (file) {
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      await user.upload(fileInput, [file]);
    }
    await user.click(screen.getByLabelText(/i consent to the processing/i));
    await user.click(screen.getByRole('button', { name: /next step/i }));
  }

  it('shows bank transfer details on the final step when bank details are enabled', async () => {
    stubFetch(true);
    const user = userEvent.setup();
    render(<ApplicationForm membershipTypes={mockTypes} />);
    await waitForSettings();

    await fillStepPersonal(user);
    await fillStepAddress(user);
    await fillStepDetails(user);

    await waitFor(() => {
      expect(screen.getByText('BE68 3631 5765 7018')).toBeDefined();
    });
    expect(screen.getByText('ING Belgium')).toBeDefined();
    expect(screen.queryByText(/our board reviews applications/i)).toBeNull();
  });

  it('shows the provisional acceptance message when bank details are disabled', async () => {
    stubFetch(false);
    const user = userEvent.setup();
    render(<ApplicationForm membershipTypes={mockTypes} />);
    await waitForSettings();

    await fillStepPersonal(user);
    await fillStepAddress(user);
    await fillStepDetails(user);

    await waitFor(() => {
      expect(screen.getByText(/board reviews applications every 3 months/i)).toBeDefined();
    });
    expect(screen.queryByText('BE68 3631 5765 7018')).toBeNull();
  });

  it('submits KYC fields and the uploaded file as FormData', async () => {
    stubFetch(false);
    const user = userEvent.setup();
    render(<ApplicationForm membershipTypes={mockTypes} />);
    await waitForSettings();

    await fillStepPersonal(user);
    await fillStepAddress(user);
    await fillStepDetails(
      user,
      new File(['passport'], 'passport.pdf', { type: 'application/pdf' }),
    );

    await user.click(screen.getByRole('button', { name: /complete application/i }));

    await waitFor(() =>
      expect(
        fetchCalls.some((call) => call.url.includes('/api/membership-applications')),
      ).toBe(true),
    );

    const submitCall = fetchCalls.find((call) =>
      call.url.includes('/api/membership-applications'),
    );
    expect(submitCall?.init?.body).toBeInstanceOf(FormData);

    const body = submitCall?.init?.body as FormData;
    expect(body.get('identificationDocumentType')).toBe('PASSPORT');
    expect(body.get('identificationDocumentNumber')).toBe('P1234567');
    expect(body.get('profession')).toBe('Physician');
    expect(body.get('membershipType')).toBe('FULL');
    expect(body.get('files')).toBeInstanceOf(File);
  });
});
