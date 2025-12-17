import styled from 'styled-components';import { Flex } from '@sentry/scraps/layout';


// Template expressions with dynamic values - these should NOT be transformed
const DynamicGap = styled("div")`
  display: flex;
  gap: ${theme.spacing.md};
  flex-direction: row;
`;

// Pure flex with no dynamic values - this SHOULD be transformed


function MyComponent() {
  return (
    <DynamicGap>
      <Flex justify="center">
        <span>Content</span>
      </Flex>
    </DynamicGap>
  );
}
