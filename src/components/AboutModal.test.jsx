import { render, screen as rtlScreen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AboutModal from './AboutModal';

describe('🏖️ AboutModal', () => {
    const openModal = async () => {
        const user = userEvent.setup();

        render(<AboutModal />);
        await user.click(rtlScreen.getByRole('button', { name: /about/i }));

        return user;
    };

    it('Is closed by default', () => {
        render(<AboutModal />);

        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('Opens from the About button', async () => {
        await openModal();

        expect(rtlScreen.getByRole('dialog', { name: /what is npmrunner/i })).toBeInTheDocument();
    });

    it('Closes with the close button and returns focus to the trigger', async () => {
        const user = await openModal();

        await user.click(rtlScreen.getByRole('button', { name: 'Close' }));

        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(rtlScreen.getByRole('button', { name: /about/i })).toHaveFocus();
    });

    it('Closes with the Got it button', async () => {
        const user = await openModal();

        await user.click(rtlScreen.getByRole('button', { name: 'Got it' }));

        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('Closes with Escape', async () => {
        const user = await openModal();

        await user.keyboard('{Escape}');

        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('Closes on a backdrop click but not on a click inside the modal', async () => {
        await openModal();
        const dialog = rtlScreen.getByRole('dialog');

        fireEvent.mouseDown(dialog);
        expect(rtlScreen.getByRole('dialog')).toBeInTheDocument();

        fireEvent.mouseDown(dialog.parentElement);
        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
