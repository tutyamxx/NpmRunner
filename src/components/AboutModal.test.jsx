import { render, screen as rtlScreen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AboutModal from './AboutModal';

const REPO_URL = 'https://github.com/tutyamxx/NpmRunner';

describe('🏖️ AboutModal', () => {
    const openModal = async () => {
        const user = userEvent.setup();

        render(<AboutModal repoUrl={REPO_URL} />);
        await user.click(rtlScreen.getByRole('button', { name: /what is npmrunner/i }));

        return user;
    };

    it('Is closed by default', () => {
        render(<AboutModal repoUrl={REPO_URL} />);

        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('Opens from the About button', async () => {
        await openModal();

        expect(rtlScreen.getByRole('dialog', { name: /what is/i })).toBeInTheDocument();
    });

    it('Closes with the close button and returns focus to the trigger', async () => {
        const user = await openModal();

        await user.click(rtlScreen.getByRole('button', { name: 'Close' }));

        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(rtlScreen.getByRole('button', { name: /what is npmrunner/i })).toHaveFocus();
    });

    it('Closes with the Got it button', async () => {
        const user = await openModal();

        await user.click(rtlScreen.getByRole('button', { name: 'Got it' }));

        expect(rtlScreen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('Stays open when Escape is pressed', async () => {
        const user = await openModal();

        await user.keyboard('{Escape}');
        expect(rtlScreen.getByRole('dialog')).toBeInTheDocument();
    });

    it('Stays open on a backdrop click or a click inside the modal', async () => {
        const user = await openModal();
        const dialog = rtlScreen.getByRole('dialog');

        await user.click(dialog);
        expect(rtlScreen.getByRole('dialog')).toBeInTheDocument();

        await user.click(dialog.parentElement);
        expect(rtlScreen.getByRole('dialog')).toBeInTheDocument();
    });

    it('Links to the GitHub repository in a new tab', async () => {
        await openModal();

        const repoLink = rtlScreen.getByRole('link', { name: /tutyamxx\/NpmRunner/i });
        expect(repoLink).toHaveAttribute('href', REPO_URL);
        expect(repoLink).toHaveAttribute('target', '_blank');
        expect(repoLink).toHaveAttribute('rel', 'noreferrer');
    });
});
